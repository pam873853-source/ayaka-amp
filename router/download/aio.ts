/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * aio
 * Creator: AyakaSync nya
 * Base: https://downr.org
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: req scrape bawa url
 */
import { Request, Response } from '../_types';

const BASE = 'https://downr.org';
const USER_AGENT = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Mobile Safari/537.36';

async function session() {
    const res = await fetch(`${BASE}/.netlify/functions/analytics`, {
        headers: { 'User-Agent': USER_AGENT, Referer: `${BASE}/` },
        signal: AbortSignal.timeout(15000)
    });
    if (!res.ok) throw new Error(`Session init gagal (HTTP ${res.status})`);
    const h: any = res.headers;
    const raw: string[] = typeof h.getSetCookie === 'function'
        ? h.getSetCookie()
        : [res.headers.get('set-cookie')].filter(Boolean) as string[];
    return raw.map(c => c.split(';')[0]).join('; ');
}

function convert(url: string, cookie: string) {
    return fetch(`${BASE}/.netlify/functions/bbc`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Origin: BASE,
            Referer: `${BASE}/`,
            'User-Agent': USER_AGENT,
            ...(cookie ? { Cookie: cookie } : {})
        },
        body: JSON.stringify({ url }),
        signal: AbortSignal.timeout(40000)
    });
}

const fail = (res: Response, code: number, message: string) => res.status(code).json({ status: false, message });

// GET /api/v1/download/aio?url=<link video/postingan>
export default async function aio(req: Request, res: Response) {
    const link = String(req.query.url || req.body?.url || '').trim();
    if (!link) return fail(res, 400, "Parameter 'url' diperlukan.");
    if (!/^https?:\/\//i.test(link)) return fail(res, 400, 'URL tidak valid (harus diawali http:// atau https://)');
    try {
        let cookie = await session();
        let r = await convert(link, cookie);

        if (r.status === 403) {
            const text = await r.text();
            if (text.trim() !== 'user_retry_required') return fail(res, 403, 'Access forbidden');
            cookie = await session();
            r = await convert(link, cookie);
            if (r.status === 403) return fail(res, 403, 'Access forbidden');
        }
        if (r.status === 429) return fail(res, 429, 'Kebanyakan request, coba lagi nanti');

        const json: any = await r.json().catch(() => null);
        if (!json) return fail(res, 502, `Respon downr tidak valid (HTTP ${r.status})`);
        if (json.error) return fail(res, 400, typeof json.error === 'string' && json.error.trim() ? json.error : 'URL tidak valid atau tidak didukung');

        return res.json({
            status: true,
            result: {
                source: json.source || null,
                title: json.title || null,
                thumbnail: json.thumbnail || null,
                url: json.url || link,
                medias: (json.medias || []).map((m: any) => ({
                    type: m.type || null,
                    quality: m.quality || null,
                    extension: m.extension || null,
                    is_audio: m.is_audio ?? null,
                    url: m.url
                }))
            }
        });
    } catch (e: any) {
        return fail(res, 500, e?.message || 'Gagal mengambil media');
    }
}
