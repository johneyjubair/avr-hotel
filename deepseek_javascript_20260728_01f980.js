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

        const advanceBookings = [];
        for (let i = 1; i < rows.length; i++) {
            const r = rows[i];
            if (r[2] === 'advance' && r[3] !== 'Closed') {
                advanceBookings.push({
                    sn: r[1] || '',
                    guestName: r[4] || '',
                    phone: r[5] || '',
                    roomNumber: r[6] || '',
                    checkInDate: r[9] || '',
                    checkInTime: r[10] || '12:00',
                    checkOutDate: r[11] || '',
                    totalAmount: parseFloat(r[17]) || 0,
                    advanceGpay: parseFloat(r[18]) || 0
                });
            }
        }

        // Sort by check-in date
        advanceBookings.sort((a, b) => new Date(a.checkInDate) - new Date(b.checkInDate));

        return {
            statusCode: 200,
            body: JSON.stringify(advanceBookings)
        };
    } catch (error) {
        console.error('fetch advance bookings error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};