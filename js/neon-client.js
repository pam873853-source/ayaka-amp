async function dbCall(action, data = {}) {
    const res = await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, data })
    });
    if (!res.ok) throw new Error(`DB ${action} failed: ${res.status}`);
    return res.json();
}

// Versi yang tetap mengembalikan pesan error dari server
async function orderCall(action, data = {}) {
    const res = await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, data })
    });
    let j = {};
    try { j = await res.json(); } catch (e) {}
    if (!res.ok || j.success === false) {
        const err = new Error(j.error || `Server ${res.status}`);
        err.status = res.status; err.data = j;
        throw err;
    }
    return j;
}

export class NeonClient {
    // Orders
    async createOrder(d) { return orderCall('createOrder', d); }
    async getOrder(orderId, email) { return (await orderCall('getOrder', { orderId, email })).order; }
    async getMyOrders(email) { return (await orderCall('getMyOrders', { email })).rows || []; }
    async markOrderWaiting(orderId, email) { return (await orderCall('markOrderWaiting', { orderId, email })).order; }
    async cancelOrder(orderId, email) { return (await orderCall('cancelOrder', { orderId, email })).order; }
    async deleteMyOrders(orderId) { return orderCall('deleteMyOrders', orderId ? { orderId } : { all: true }); }
    async claimOrder(orderId, email) { return orderCall('claimOrder', { orderId, email }); }

    // Auth / sesi real-time (cookie HttpOnly ayk_sess)
    async login(data) { return orderCall('login', data); }
    async me() { return orderCall('me'); }
    async logout(all = false) { return orderCall('logout', { all }); }
    async mySessions() { return orderCall('mySessions'); }
    async revokeSession(sessionId) { return orderCall('revokeSession', { sessionId }); }
    async consumeLimit(amount = 1) { return orderCall('consumeLimit', { amount }); }
    async updateProfile(d) { return orderCall('updateProfile', d); }
    async getAvatar() { return orderCall('getAvatar'); }
    async getCover() { return orderCall('getCover'); }
    async claimStarter() { return orderCall('claimStarter'); }
    async myBills() { return (await orderCall('myBills')).rows || []; }
    async adminListOrders(cred) { return (await orderCall('adminListOrders', cred)).rows || []; }
    async adminSetOrderStatus(cred, orderId, status) { return (await orderCall('adminSetOrderStatus', { ...cred, orderId, status })).order; }

    // Stok akun Alight Motion Premium (Bulk Akun)
    async amStockInfo() { return orderCall('amStockInfo'); }
    async amStockClaim(amount) { return orderCall('amStockClaim', { amount }); }
    async amStockMine(limit = 50) { return (await orderCall('amStockMine', { limit })).rows || []; }
    async adminAmStockAdd(cred, text, pkg) { return orderCall('adminAmStockAdd', { ...cred, text, package: pkg }); }
    async adminAmStockList(cred, opts = {}) { return orderCall('adminAmStockList', { ...cred, ...opts }); }
    async adminAmStockDelete(cred, opts = {}) { return orderCall('adminAmStockDelete', { ...cred, ...opts }); }
    async adminAmStockRelease(cred, ids) { return orderCall('adminAmStockRelease', { ...cred, ids }); }

    isConfigured() { return true; }

    // Site status / maintenance / total pengunjung
    async getSiteStatus() { return orderCall('getSiteStatus'); }
    async registerVisit(visitorId) { return orderCall('registerVisit', { visitorId }); }
    async adminSetMaintenance(cred, enabled, message) { return orderCall('adminSetMaintenance', { ...cred, enabled, message }); }

    // Users
    async upsertUser(userData) { return dbCall('upsertUser', userData); }
    async getUsers() { try { return (await dbCall('getUsers')).rows || []; } catch { return []; } }
    async getUserByEmail(email) { try { return (await dbCall('getUserByEmail', { email })).user; } catch { return null; } }

    // Sessions
    async startSession(sessionData) { return dbCall('startSession', sessionData); }
    async endSession(sessionId) { return dbCall('endSession', { sessionId }); }
    async heartbeatSession(sessionId) { return dbCall('heartbeatSession', { sessionId }); }
    async getActiveSessions() { try { return (await dbCall('getActiveSessions')).rows || []; } catch { return []; } }
    async getSessionHistory() { try { return (await dbCall('getSessionHistory')).rows || []; } catch { return []; } }

    // Activations
    async addActivation(logData) { return dbCall('addActivation', logData); }
    async getActivations() { try { return (await dbCall('getActivations')).rows || []; } catch { return []; } }

    // Reports
    async addReport(reportData) { return dbCall('addReport', reportData); }
    async getReports() { try { return (await dbCall('getReports')).rows || []; } catch { return []; } }

    // Visitors
    async updatePresence(visitorId, page = null) {
        return dbCall('updatePresence', { visitorId, page, userAgent: navigator.userAgent });
    }
    async getActiveVisitors() { try { return (await dbCall('getActiveVisitors')).count; } catch { return null; } }

    // Uptime
    async recordUptime(responseMs = 0) {
        return dbCall('recordUptime', { responseMs, appVersion: '1.0.0' });
    }
    async getUptimeStats() {
        try { return await dbCall('getUptimeStats'); }
        catch { return { total: 0, upCount: 0, uptimePercentage: '100.0' }; }
    }

    // Payments
    async addPayment(paymentData) { return dbCall('addPayment', paymentData); }
    async getPayments() { try { return (await dbCall('getPayments')).rows || []; } catch { return []; } }

    // Vouchers
    async redeemVoucher(code, email) { return orderCall('redeemVoucher', { code, email }); }
    async createVoucher(voucherData) { return dbCall('createVoucher', voucherData); }
}

export const neonDb = new NeonClient();