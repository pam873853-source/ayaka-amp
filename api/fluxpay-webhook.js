// Webhook FluxPay → https://ayakasync.biz.id/webhook/fluxpay
// (juga diterima di /api/v1/status bila ber-header X-FluxPay-Signature)
// (POST ber-header X-FluxPay-Signature di /api/v1/status diarahkan ke sini lewat vercel.json;
//  URL lama /api/fluxpay-webhook tetap berfungsi)
// Verifikasi X-FluxPay-Signature (HMAC-SHA256 "{timestamp}.{rawBody}" dengan API key), lalu update pesanan.
import { neon } from '@neondatabase/serverless';
import { verifyWebhook, mapStatus } from './_lib/fluxpay.js';
import { claimPaidOrders } from './_lib/account.js';

export const config = { api: { bodyParser: false } };

const sql = process.env.NEON_DATABASE_URL ? neon(process.env.NEON_DATABASE_URL) : null;

function readRaw(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        req.on('data', c => chunks.push(c));
        req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
    });
}

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
    const raw = typeof req.body === 'string' ? req.body : await readRaw(req);
    const ts = req.headers['x-fluxpay-timestamp'];
    const sig = req.headers['x-fluxpay-signature'];
    if (!verifyWebhook(raw, ts, sig)) return res.status(401).json({ success: false, error: 'Signature tidak valid' });
    if (!sql) return res.status(500).json({ success: false, error: 'Database belum dikonfigurasi' });

    let ev;
    try { ev = JSON.parse(raw); } catch { return res.status(400).json({ success: false, error: 'JSON tidak valid' }); }
    const trx = ev?.data || {};
    const orderId = String(trx.reference_id || '').toUpperCase();
    if (!orderId || !trx.id) return res.status(200).json({ success: true, ignored: true });

    const rows = await sql`SELECT * FROM payments WHERE order_id = ${orderId} LIMIT 1`;
    const row = rows[0];
    if (!row || row.gateway_trx_id !== trx.id) return res.status(200).json({ success: true, ignored: 'order tidak dikenal' });

    const st = mapStatus(trx.status || String(ev.event || '').replace('transaction.', ''));
    const now = Date.now();
    if (st === 'paid') {
        if (Number(trx.amount) !== Number(row.amount_num)) {
            console.error('fluxpay webhook amount mismatch', orderId, trx.amount, row.amount_num);
            return res.status(200).json({ success: true, ignored: 'nominal tidak cocok' });
        }
        // Bayar tetap dihitung walau pesanan sempat ditandai expired/batal di sisi Ayaka
        await sql`UPDATE payments SET status = 'paid', updated_at = ${now}, paid_at = COALESCE(paid_at, ${Date.parse(trx.paid_at || '') || now})
            WHERE order_id = ${orderId} AND status <> 'paid'`;
        try { await claimPaidOrders(sql, row.user_email); } catch (e) { console.error('fluxpay webhook apply', orderId, e); }
    } else if (st !== 'pending') {
        await sql`UPDATE payments SET status = ${st}, updated_at = ${now} WHERE order_id = ${orderId} AND status IN ('pending', 'waiting')`;
    }
    return res.status(200).json({ success: true });
}
