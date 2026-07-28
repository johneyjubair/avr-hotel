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
            return {
                statusCode: 200,
                body: JSON.stringify({
                    bookedToday: 0,
                    occupancyRate: 0,
                    todayCheckins: [],
                    revenue: { total: 0, cash: 0, gpay: 0, kitchen: 0 },
                    activeBookings: []
                })
            };
        }

        const today = new Date().toISOString().split('T')[0];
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
                kitchenUsed: r[15] || 'No',
                kitchenCharge: parseFloat(r[16]) || 0,
                totalAmount: parseFloat(r[17]) || 0,
                advanceGpay: parseFloat(r[18]) || 0,
                paymentCash: parseFloat(r[20]) || 0,
                paymentGpay: parseFloat(r[21]) || 0,
                balanceDue: parseFloat(r[22]) || 0
            });
        }

        // Today's check-ins
        const todayCheckins = bookings.filter(b => b.checkInDate === today && b.status !== 'Closed' && b.status !== 'Checked-out');

        // Active bookings (not closed/checked-out)
        const activeBookings = bookings.filter(b => b.status !== 'Closed' && b.status !== 'Checked-out');

        // Revenue
        const revenue = {
            total: 0,
            cash: 0,
            gpay: 0,
            kitchen: 0
        };
        todayCheckins.forEach(b => {
            revenue.total += b.totalAmount;
            revenue.cash += b.paymentCash || 0;
            revenue.gpay += (b.advanceGpay || 0) + (b.paymentGpay || 0);
            revenue.kitchen += b.kitchenCharge || 0;
        });

        // Occupancy rate (assuming 18 rooms total)
        const bookedToday = todayCheckins.length;
        const occupancyRate = Math.round((bookedToday / 18) * 100);

        return {
            statusCode: 200,
            body: JSON.stringify({
                bookedToday,
                occupancyRate,
                todayCheckins,
                revenue,
                activeBookings
            })
        };
    } catch (error) {
        console.error('dashboard stats error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};