// =======================================================
// FLUXPAY — payment gateway QRIS untuk pembelian Plan
// Docs: https://fluxpay.id/docs  (base https://api.fluxpay.id/v1)
// Env : FLUXPAY_SLUG, FLUXPAY_API_KEY  (hanya di server, jangan di frontend)
// =======================================================
import crypto from 'node:crypto';

const BASE = 'https://api.fluxpay.id/v1';

export const fluxpayEnabled = () => !!(process.env.FLUXPAY_SLUG && process.env.FLUXPAY_API_KEY);

export class FluxPayError extends Error {
    constructor(message, info = {}) {
        super(message);
        this.name = 'FluxPayError';
        this.code = info.code || 'fluxpay_error';
        this.httpStatus = info.httpStatus || 502;
        this.field = info.field || null;
    }
}

// Padanan fungsi fluxpay($method, $path, $body, $idemKey) dari contoh PHP
export async function fluxpay(method, path, body = null, idemKey = null) {
    if (!fluxpayEnabled()) throw new FluxPayError('Payment gateway belum dikonfigurasi (FLUXPAY_SLUG / FLUXPAY_API_KEY)', { code: 'not_configured', httpStatus: 503 });
    const headers = {
        'X-Project-Slug': String(process.env.FLUXPAY_SLUG).trim(),
        Authorization: 'Bearer ' + String(process.env.FLUXPAY_API_KEY).trim(),
        'Content-Type': 'application/json',
        Accept: 'application/json'
    };
    if (idemKey) headers['Idempotency-Key'] = String(idemKey);
    let r;
    try {
        r = await fetch(BASE + path, {
            method, headers,
            body: body !== null ? JSON.stringify(body) : undefined,
            signal: AbortSignal.timeout(30000)
        });
    } catch (e) {
        throw new FluxPayError('Gagal menghubungi payment gateway: ' + (e?.name === 'TimeoutError' ? 'timeout' : (e?.message || 'koneksi')), { code: 'network_error' });
    }
    let json = null;
    try { json = await r.json(); } catch { json = null; }
    if (!json || typeof json !== 'object') throw new FluxPayError(`Respon payment gateway tidak terbaca (HTTP ${r.status})`, { httpStatus: 502 });
    if (!json.success) {
        const er = json.error || {};
        throw new FluxPayError(er.message || `HTTP ${r.status}`, { code: er.code, field: er.field, httpStatus: r.status >= 400 && r.status < 600 ? r.status : 502 });
    }
    return json.data;
}

// Buat tagihan QRIS. reference_id = Order ID Ayaka, Idempotency-Key = Order ID (aman bila request diulang)
export function createQrisCharge({ orderId, amount, description, customer, metadata }) {
    const body = {
        reference_id: orderId,
        amount: Math.round(Number(amount)),
        description: String(description || '').slice(0, 255)
    };
    if (customer && (customer.name || customer.email)) {
        body.customer = {};
        if (customer.name) body.customer.name = String(customer.name).slice(0, 100);
        if (customer.email) body.customer.email = String(customer.email);
    }
    if (metadata) body.metadata = metadata;
    const idem = String(orderId).replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 64).padEnd(8, '0');
    return fluxpay('POST', '/charges/qris', body, idem);
}

export const getTransaction = (trxId) => fluxpay('GET', '/transactions/' + encodeURIComponent(trxId));
export const cancelTransaction = (trxId) => fluxpay('POST', '/transactions/' + encodeURIComponent(trxId) + '/cancel');

// Status FluxPay -> status pesanan Ayaka (tabel payments)
export function mapStatus(s) {
    switch (String(s || '').toLowerCase()) {
        case 'paid': return 'paid';
        case 'expired': return 'expired';
        case 'cancelled': return 'cancelled';
        case 'failed': return 'expired';
        default: return 'pending';
    }
}

// Verifikasi webhook: HMAC-SHA256("{timestamp}.{body}", API key), timestamp maks 5 menit
export function verifyWebhook(rawBody, timestamp, signature) {
    const key = String(process.env.FLUXPAY_API_KEY || '').trim();
    if (!key || !timestamp || !signature) return false;
    const ts = Number(timestamp);
    if (!Number.isFinite(ts) || Math.abs(Math.floor(Date.now() / 1000) - ts) > 300) return false;
    const expected = crypto.createHmac('sha256', key).update(String(timestamp) + '.' + rawBody).digest('hex');
    const a = Buffer.from(String(signature)), b = Buffer.from(expected);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}
