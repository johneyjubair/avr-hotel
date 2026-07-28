const { google } = require('googleapis');

exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: 'Method Not Allowed' };
    }

    try {
        const { oldSN } = JSON.parse(event.body);
        const auth = new google.auth.GoogleAuth({
            credentials: JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEYS),
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        });
        const sheets = google.sheets({ version: 'v4', auth });

        // 1. Get all data
        const res = await sheets.spreadsheets.values.get({
            spreadsheetId: process.env.GOOGLE_SHEET_ID,
            range: 'Sheet1!A:Y',
        });
        const rows = res.data.values || [];
        if (rows.length < 2) {
            return { statusCode: 404, body: JSON.stringify({ error: 'No bookings found' }) };
        }

        // 2. Find the AB record
        let abRow = null;
        let abIndex = -1;
        for (let i = 1; i < rows.length; i++) {
            if (rows[i][1] === oldSN) {
                abRow = rows[i];
                abIndex = i;
                break;
            }
        }
        if (!abRow) {
            return { statusCode: 404, body: JSON.stringify({ error: 'Advance booking not found' }) };
        }

        // 3. Get next SN
        let maxNum = 0;
        for (const row of rows) {
            const sn = row[1] || '';
            const match = sn.match(/(\d+)/);
            if (match) {
                const num = parseInt(match[1], 10);
                if (num > maxNum) maxNum = num;
            }
        }
        const newSN = 'BK-' + String(maxNum + 1).padStart(3, '0');

        // 4. Create new booking row (copy data, mark as Booking)
        const newRow = [
            new Date().toISOString(),
            newSN,
            'booking',
            'Confirmed',
            abRow[4] || '',  // Guest Name
            abRow[5] || '',  // Phone
            abRow[6] || '',  // Room
            abRow[7] || '',  // ID Proof
            abRow[8] || '',  // ID Number
            abRow[9] || '',  // Check-in Date
            abRow[10] || '12:00',
            abRow[11] || '',
            abRow[12] || '11:00',
            abRow[13] || '',
            abRow[14] || '',
            abRow[15] || 'No',
            abRow[16] || '0',
            abRow[17] || '0',
            abRow[18] || '0',  // Advance GPay (transferred)
            abRow[19] || '',
            abRow[20] || '0',
            abRow[21] || '0',
            abRow[22] || '0',
            oldSN,  // Converted From
            ''      // Converted To
        ];

        // 5. Update old AB: status = 'Closed', Converted To = newSN
        const updateRow = [...abRow];
        updateRow[3] = 'Closed';  // Status
        updateRow[24] = newSN;    // Converted To

        // 6. Batch update: update old row + append new row
        await sheets.spreadsheets.batchUpdate({
            spreadsheetId: process.env.GOOGLE_SHEET_ID,
            resource: {
                requests: [
                    {
                        updateCells: {
                            range: {
                                sheetId: 0,
                                startRowIndex: abIndex,
                                endRowIndex: abIndex + 1,
                                startColumnIndex: 0,
                                endColumnIndex: 25
                            },
                            rows: [{ values: updateRow.map(v => ({ userEnteredValue: { stringValue: String(v) } })) }],
                            fields: 'userEnteredValue'
                        }
                    },
                    {
                        appendCells: {
                            sheetId: 0,
                            rows: [{ values: newRow.map(v => ({ userEnteredValue: { stringValue: String(v) } })) }],
                            fields: 'userEnteredValue'
                        }
                    }
                ]
            }
        });

        return {
            statusCode: 200,
            body: JSON.stringify({ success: true, newSN, oldSN })
        };
    } catch (error) {
        console.error('convert-booking error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};