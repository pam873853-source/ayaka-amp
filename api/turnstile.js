import { turnstileEnabled, isHuman, verifyTurnstileToken, issueHumanCookie, checkSecret, TS_SITE_KEY } from './_lib/guard.js';

// GET  /api/turnstile  → status verifikasi browser ini (+ site key)
// POST /api/turnstile  { token } → validasi token ke Cloudflare, lalu set cookie HttpOnly
export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    const enabled = await turnstileEnabled();

    if (req.method === 'GET') {
        const out = { enabled, verified: await isHuman(req), siteKey: enabled ? TS_SITE_KEY() : null };
        if (!enabled && TS_SITE_KEY()) { const c = await checkSecret(); out.misconfigured = true; out.codes = c.codes; }
        return res.status(200).json(out);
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
