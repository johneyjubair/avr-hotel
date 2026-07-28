const { google } = require('googleapis');

exports.handler = async (event) => {
    try {
        const query = event.queryStringParameters.q || '';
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
            return { statusCode: 200, body: JSON.stringify({ found: false }) };
        }

        // Headers: row 0
        const headers = rows[0];
        let found = null;
        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            const sn = row[1] || '';
            const phone = row[5] || '';
            if (sn === query || phone === query || sn.includes(query) || phone.includes(query)) {
                // Found - map to object
                const obj = {};
                headers.forEach((h, idx) => {
                    obj[h] = row[idx] || '';
                });
                found = obj;
                break;
            }
        }

        return {
            statusCode: 200,
            body: JSON.stringify({ found: !!found, data: found })
        };
    } catch (error) {
        console.error('search-booking error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};