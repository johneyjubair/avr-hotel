const { google } = require('googleapis');

exports.handler = async (event) => {
    try {
        const type = event.queryStringParameters.type || 'booking';
        const auth = new google.auth.GoogleAuth({
            credentials: JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEYS),
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        });
        const sheets = google.sheets({ version: 'v4', auth });

        // Get all existing SNs
        const res = await sheets.spreadsheets.values.get({
            spreadsheetId: process.env.GOOGLE_SHEET_ID,
            range: 'Sheet1!B:B',
        });
        const rows = res.data.values || [];
        let maxNum = 0;
        for (const row of rows) {
            const sn = row[0] || '';
            const match = sn.match(/(\d+)/);
            if (match) {
                const num = parseInt(match[1], 10);
                if (num > maxNum) maxNum = num;
            }
        }
        const nextNum = maxNum + 1;
        const prefix = type === 'advance' ? 'AB' : 'BK';
        const sn = prefix + '-' + String(nextNum).padStart(3, '0');

        return {
            statusCode: 200,
            body: JSON.stringify({ sn, nextNum })
        };
    } catch (error) {
        console.error('get-next-sn error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};