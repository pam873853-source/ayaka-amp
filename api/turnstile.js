import { turnstileEnabled, isHuman, verifyTurnstileToken, issueHumanCookie } from './_lib/guard.js';

// GET  /api/turnstile  → cek apakah browser ini sudah lolos verifikasi
// POST /api/turnstile  { token } → validasi token Turnstile ke Cloudflare, lalu set cookie HttpOnly
export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    const enabled = turnstileEnabled();

    if (req.method === 'GET') {
        return res.status(200).json({ enabled, verified: isHuman(req) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    if (!enabled) return res.status(200).json({ enabled: false, verified: true });

    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
    const token = body?.token;
    if (!token) return res.status(400).json({ verified: false, error: 'Token kosong' });

    try {
        const ip = String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
        const result = await verifyTurnstileToken(token, ip);
        if (!result.success) {
            return res.status(403).json({ verified: false, error: 'Verifikasi gagal', codes: result['error-codes'] || [] });
        }
        const exp = issueHumanCookie(res);
        return res.status(200).json({ verified: true, expiresAt: exp });
    } catch (e) {
        return res.status(502).json({ verified: false, error: 'Tidak bisa menghubungi Cloudflare: ' + e.message });
    }
}
