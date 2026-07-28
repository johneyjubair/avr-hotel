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

        let found = null;
        for (let i = 1; i < rows.length; i++) {
            const r = rows[i];
            const name = (r[4] || '').toLowerCase();
            const phone = r[5] || '';
            if (phone === query || name.includes(query.toLowerCase())) {
                const balance = parseFloat(r[22]) || 0;
                if (balance > 0 && r[3] !== 'Closed' && r[3] !== 'Checked-out') {
                    found = {
                        room: r[6] || 'N/A',
                        guest: r[4] || 'Unknown',
                        phone: phone,
                        balance: balance,
                        sn: r[1] || ''
                    };
                    break;
                }
            }
        }

        return {
            statusCode: 200,
            body: JSON.stringify({ found: !!found, data: found })
        };
    } catch (error) {
        console.error('pending balance error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};