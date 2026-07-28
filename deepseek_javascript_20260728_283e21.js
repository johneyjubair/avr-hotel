const { google } = require('googleapis');

exports.handler = async () => {
    try {
        const auth = new google.auth.GoogleAuth({
            credentials: JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEYS),
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        });
        const sheets = google.sheets({ version: 'v4', auth });

        const res = await sheets.spreadsheets.values.get({
            spreadsheetId: process.env.GOOGLE_SHEET_ID,
            range: 'Sheet1!A:Y',
        });
        const rows = res.data.values || [];
        if (rows.length < 2) {
            return { statusCode: 200, body: JSON.stringify([]) };
        }

        const bookings = [];
        for (let i = 1; i < rows.length; i++) {
            const r = rows[i];
            bookings.push({
                sn: r[1] || '',
                type: r[2] || '',
                status: r[3] || '',
                guestName: r[4] || '',
                phone: r[5] || '',
                roomNumber: r[6] || '',
                checkInDate: r[9] || '',
                checkInTime: r[10] || '',
                checkOutDate: r[11] || '',
                checkOutTime: r[12] || '',
                nights: r[14] || '1',
                totalAmount: parseFloat(r[17]) || 0,
                balanceDue: parseFloat(r[22]) || 0
            });
        }

        return {
            statusCode: 200,
            body: JSON.stringify(bookings)
        };
    } catch (error) {
        console.error('get-bookings error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};