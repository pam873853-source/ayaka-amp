/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Instagram Downloader V2
 * Creator: t.me/OlpiEditz
 * RestApis: ayakasync-am.my.id
 * Note: Support Auto Deteksi Foto/Video & Juga HD
 */
import { Request, Response } from '../_types';

const BASE = 'https://igexport.com';
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36';
const IG_RE = /^https?:\/\/(www\.|m\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel|reels|tv|stories)\/[\w.-]+/i;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const fail = (res: Response, code: number, message: string) => res.status(code).json({ status: false, message });

// Auto deteksi: reel / tv / stories -> ig-reels, selain itu (post / carousel) -> ig-photo
const detect = (url: string) => /\/(reels?|tv|stories)\//i.test(url) ? 'ig-reels' : 'ig-photo';

// Ambil session cookie dari halaman igexport (seperti cookie jar di script asli)
async function getCookie() {
    try {
        const r = await fetch(`${BASE}/id/video-download/`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(10000) });
        const set = (r.headers as any).getSetCookie?.() || [r.headers.get('set-cookie')].filter(Boolean);
        return set.map((c: string) => c.split(';')[0]).join('; ');
    } catch { return ''; }
}

async function callApi(endpoint: string, url: string, cookie: string, retries = 2) {
    let last: any;
    for (let attempt = 1; attempt <= retries; attempt++) {
        if (attempt > 1) await sleep(2000);
        try {
            const r = await fetch(`${BASE}/api/${endpoint}/?url=${encodeURIComponent(url)}`, {
                headers: {
                    'User-Agent': UA,
                    Referer: `${BASE}/id/video-download/`,
                    Accept: 'application/json, text/plain, */*',
                    'Sec-Fetch-Dest': 'empty',
                    'Sec-Fetch-Mode': 'cors',
                    'Sec-Fetch-Site': 'same-origin',
                    ...(cookie ? { Cookie: cookie } : {})
                },
                signal: AbortSignal.timeout(25000)
            });
            if ([502, 503, 504].includes(r.status)) { last = new Error(`igexport HTTP ${r.status}`); continue; }
            const data: any = await r.json().catch(() => null);
            if (!data) throw new Error(`igexport HTTP ${r.status}`);
            if (!data.ok) throw new Error(data.error === 'not_found' ? 'Postingan tidak ditemukan / akun privat' : (data.error || 'Gagal memproses URL'));
            return { data, attempt };
        } catch (e: any) {
            last = e?.name === 'TimeoutError' ? new Error('timeout') : e;
            if (!/timeout|HTTP 5/.test(String(last?.message))) break;
        }
    }
    throw last || new Error('Gagal menghubungi igexport');
}

function normalize(media: any) {
    const list = Array.isArray(media?.items) ? media.items : (media?.videoUrl ? [{ type: 'video', url: media.videoUrl, thumbnailUrl: media.thumbnailUrl, filename: media.filename }] : []);
    return list.filter((i: any) => i?.url).map((i: any) => ({
        type: i.type === 'image' ? 'image' : (i.type || 'video'),
        url: i.url,
        thumbnail: i.thumbnailUrl || null,
        filename: i.filename || null
    }));
}

// GET /api/v1/download/instagram-v2?url=<link instagram>
export default async function instagramV2(req: Request, res: Response) {
    const url = String(req.query.url || req.body?.url || '').trim();
    if (!url) return fail(res, 400, "Parameter 'url' diperlukan.");
    if (!IG_RE.test(url)) return fail(res, 400, 'URL Instagram tidak valid (contoh: https://www.instagram.com/reel/xxxx/ atau /p/xxxx/)');

    const first = detect(url);
    const cookie = await getCookie();
    const errors: string[] = [];
    // Jika endpoint hasil deteksi gagal, coba endpoint satunya
    for (const endpoint of [first, first === 'ig-reels' ? 'ig-photo' : 'ig-reels']) {
        try {
            const { data, attempt } = await callApi(endpoint, url, cookie);
            const medias = normalize(data.media);
            if (!medias.length) throw new Error('Media tidak ditemukan');
            const shortcode = data.media?.shortcode || (url.match(/\/(?:p|reels?|tv)\/([\w-]+)/i)?.[1] ?? null);
            return res.json({
                status: true,
                message: `Berhasil mengambil ${medias.length} media Instagram`,
                result: {
                    shortcode,
                    detected_type: first === 'ig-reels' ? 'video/reel' : 'photo/post',
                    total: medias.length,
                    medias,
                    source: url,
                    attempt,
                    timestamp: new Date().toISOString()
                }
            });
        } catch (e: any) {
            errors.push(`${endpoint}: ${e?.message || String(e)}`);
        }
    }
    const notFound = errors.every(e => /tidak ditemukan/.test(e));
    return fail(res, notFound ? 404 : 502, 'Gagal mengambil media Instagram: ' + errors.join(' | '));
}
