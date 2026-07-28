const { google } = require('googleapis');

exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: 'Method Not Allowed' };
    }

    try {
        const data = JSON.parse(event.body);
        const auth = new google.auth.GoogleAuth({
            credentials: JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEYS),
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        });
        const sheets = google.sheets({ version: 'v4', auth });

        const row = [
            new Date().toISOString(),
            data.sn || '',
            data.bookingType || 'booking',
            data.bookingType === 'advance' ? 'Advance' : 'Confirmed',
            data.guestName || '',
            data.phone || '',
            data.roomNumber || '',
            data.idProof || '',
            data.idNumber || '',
            data.checkInDate || '',
            data.checkInTime || '12:00',
            data.checkOutDate || '',
            data.checkOutTime || '11:00',
            data.pax || '',
            data.nights || '',
            data.kitchenUsed || 'No',
            data.kitchenCharge || '0',
            data.totalAmount || '0',
            data.advanceGpay || '0',
            data.advancePaidOn || '',
            data.paymentCash || '0',
            data.paymentGpay || '0',
            data.balanceDue || '0',
            '', // Converted From
            ''  // Converted To
        ];

        await sheets.spreadsheets.values.append({
            spreadsheetId: process.env.GOOGLE_SHEET_ID,
            range: 'Sheet1!A:Y',
            valueInputOption: 'USER_ENTERED',
            resource: { values: [row] }
        });

        return {
            statusCode: 200,
            body: JSON.stringify({ success: true, sn: data.sn })
        };
    } catch (error) {
        console.error('save-booking error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};