/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * All In One Downloader (sumber: allinonedownloader.com)
 * Creator: t.me/AyakaSync
 * RestApis: ayakasync-am.my.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: Support Berbagai Platform (TikTok, Instagram, Facebook, YouTube, X, dll).
 *       allinonedownloader.com wajib token Cloudflare Turnstile -> diambil dari API solver.
 *       Alamat solver bisa diganti lewat env AIO_SOLVER_URL (default api.ikyyxd.my.id).
 *       Bila solver / allinonedownloader gagal, otomatis dialihkan ke provider cadangan:
 *       downr (/download/aio), lalu snaptik untuk link TikTok / Douyin.
 *       Semua link media di hasil diubah ke server Ayaka sendiri:
 *       <baseUrl>/download/proxy?t=...&apikey=<api key kamu>
 */
import crypto from 'node:crypto';
import { Request, Response } from '../_types';
import { proxyUrl } from '../scrapr/_handler';
import aioFallback from './aio';
import { douyinDownload } from './douyin-downloader';

const CREATOR = 't.me/AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const BASE = 'https://ayakasync-am.my.id/api/v1';
const SITE = 'https://allinonedownloader.com';
const SITEKEY = '0x4AAAAAACm5JpnQ9wkl8EIR';
const AES_IV_HEX = 'afc4e290725a3bf0ac4d3ff826c43c10';
const SOLVER = process.env.AIO_SOLVER_URL || 'https://api.ikyyxd.my.id/bypass/turnstile-cf-min';
const SOLVER_MS = Number(process.env.AIO_SOLVER_TIMEOUT_MS) || 35000; // Vercel maxDuration 60 detik -> sisakan waktu untuk fallback
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36';

type Handler = (req: Request, res: Response) => any;

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });

// AES-256-CBC, ZeroPadding, output base64 (sama dengan CryptoJS di situs)
export function encryptUrl(url: string, tokenHex: string) {
    const key = Buffer.from(tokenHex, 'hex');
    if (![16, 24, 32].includes(key.length)) throw err(502, 'Token halaman allinonedownloader tidak valid');
    const iv = Buffer.from(AES_IV_HEX, 'hex');
    const data = Buffer.from(url, 'utf8');
    const pad = data.length % 16 ? 16 - (data.length % 16) : 0;
    const c = crypto.createCipheriv(`aes-${key.length * 8}-cbc`, key, iv);
    c.setAutoPadding(false);
    return Buffer.concat([c.update(Buffer.concat([data, Buffer.alloc(pad)])), c.final()]).toString('base64');
}

async function solveTurnstile(): Promise<string> {
    const u = `${SOLVER}?url=${encodeURIComponent(SITE + '/in/')}&sitekey=${encodeURIComponent(SITEKEY)}`;
    let r: globalThis.Response;
    try { r = await fetch(u, { signal: AbortSignal.timeout(SOLVER_MS) }); }
    catch { throw err(504, 'API solver Turnstile tidak merespons (timeout).'); }
    const j: any = await r.json().catch(() => null);
    const t = j?.result?.token || j?.token;
    if (!r.ok || !t) throw err(502, `API solver Turnstile gagal (HTTP ${r.status}).`);
    return String(t);
}

const cookiesOf = (res: globalThis.Response) => {
    const h: any = res.headers;
    const raw: string[] = typeof h.getSetCookie === 'function' ? h.getSetCookie() : [res.headers.get('set-cookie')].filter(Boolean) as string[];
    return raw.map((c) => c.split(';')[0]).join('; ');
};

export async function allInOne(target: string) {
    const [ttoken, page] = await Promise.all([
        solveTurnstile(),
        fetch(`${SITE}/in/`, { headers: { 'User-Agent': UA, Referer: SITE }, signal: AbortSignal.timeout(20000) })
    ]);
    const html = await page.text();
    const cookie = cookiesOf(page);
    const scc = (html.match(/id=["']scc["'][^>]*value=["']([^"']+)["']/i) || [])[1];
    const token = (html.match(/id=["']token["'][^>]*value=["']([^"']+)["']/i) || [])[1];
    if (!scc) throw err(502, 'Input #scc (endpoint dinamis) tidak ditemukan.');
    if (!token) throw err(502, 'Input #token tidak ditemukan.');

    const body = new URLSearchParams({ url: target, token, urlhash: encryptUrl(target, token), ttoken });
    const r = await fetch(`${SITE}${scc}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            Accept: 'application/json, text/javascript, */*; q=0.01',
            Origin: SITE, Referer: `${SITE}/in/`, 'X-Requested-With': 'XMLHttpRequest', 'User-Agent': UA,
            ...(cookie ? { Cookie: cookie } : {})
        },
        body: body.toString(),
        signal: AbortSignal.timeout(30000)
    });
    const text = await r.text();
    let data: any; try { data = JSON.parse(text); } catch { data = text; }
    if (!r.ok || typeof data !== 'object' || !data) throw err(502, `allinonedownloader menolak permintaan (${String(text).slice(0, 60) || 'HTTP ' + r.status}).`);
    return data;
}

// Ubah semua link http(s) di hasil menjadi link server Ayaka (base URL + API key pemanggil)
// (link sumber yang diminta pengguna tidak diubah)
function rewrite(v: any, req: Request, referer: string, keep = ''): any {
    if (Array.isArray(v)) return v.map((x) => rewrite(x, req, referer, keep));
    if (v && typeof v === 'object') { const o: any = {}; for (const [k, x] of Object.entries(v)) o[k] = rewrite(x, req, referer, keep); return o; }
    if (typeof v === 'string' && /^https?:\/\//i.test(v) && v !== keep) return proxyUrl(req, v, referer);
    return v;
}

// Jalankan provider cadangan (downr) dan tangkap hasil JSON-nya
async function fallback(req: Request, link: string) {
    let out: any = null, code = 200;
    const fake: any = { status(c: number) { code = c; return fake; }, set() { return fake; }, json(b: any) { out = b; return fake; }, send(b: any) { out = b; return fake; } };
    await aioFallback({ ...req, query: { url: link }, body: {} }, fake);
    return { code, out };
}

// GET /download/all-in-one?url=<link video/postingan>
async function handler(req: Request, res: Response) {
    const link = String(req.query.url || req.body?.url || '').trim();
    if (!link) return fail(res, 400, "Parameter 'url' diperlukan (link video / postingan).");
    if (!/^https?:\/\//i.test(link)) return fail(res, 400, 'URL tidak valid (harus diawali http:// atau https://)');
    const r = { ...req, baseUrl: req.baseUrl || BASE };
    const noFallback = /^(0|false|no)$/i.test(String(req.query.fallback ?? ''));

    let reason = '';
    try {
        const data = await allInOne(link);
        return res.json({ status: true, creator: CREATOR, channel: CHANNEL, message: 'Sukses', provider: 'allinonedownloader', result: rewrite(data, r, `${SITE}/`, link) });
    } catch (e: any) {
        reason = e?.message || 'allinonedownloader gagal';
        if (noFallback) return fail(res, Number(e?.status) || 502, reason);
    }

    const fb = await fallback(r, link).catch((e) => ({ code: 500, out: { status: false, message: e?.message } }));
    if (fb.out?.status) {
        return res.json({ status: true, creator: CREATOR, channel: CHANNEL, message: 'Sukses (provider cadangan)', provider: 'downr', note: reason, result: rewrite(fb.out.result, r, 'https://downr.org/', link) });
    }
    const fbReason = fb.out?.message || 'tidak diketahui';

    // Cadangan kedua: snaptik (TikTok / Douyin)
    if (/(tiktok\.com|douyin\.com)\//i.test(link)) {
        try {
            const d = await douyinDownload(link);
            const dl = d.download_link || {};
            const medias = [
                dl.no_watermark_hd && { type: 'video', quality: 'HD No Watermark', extension: 'mp4', url: dl.no_watermark_hd },
                dl.no_watermark && { type: 'video', quality: 'No Watermark', extension: 'mp4', url: dl.no_watermark },
                dl.watermark && { type: 'video', quality: 'Watermark', extension: 'mp4', url: dl.watermark },
                (dl.mp3 || d.audio) && { type: 'audio', quality: 'MP3', extension: 'mp3', url: dl.mp3 || d.audio },
                ...(Array.isArray(d.photos) ? d.photos : []).map((p: any) => ({ type: 'image', quality: 'Foto', extension: 'jpg', url: typeof p === 'string' ? p : p?.url }))
            ].filter((m: any) => m && m.url);
            return res.json({ status: true, creator: CREATOR, channel: CHANNEL, message: 'Sukses (provider cadangan)', provider: 'snaptik', note: `${reason} downr: ${fbReason}`,
                result: rewrite({ source: /douyin/i.test(link) ? 'douyin' : 'tiktok', title: d.title || null, author: d.author?.nickname || d.artist || null, thumbnail: d.cover || null, url: link, medias }, r, 'https://snaptik.fi/', link) });
        } catch (e: any) { return fail(res, Number(e?.status) || 502, `${reason} Provider cadangan juga gagal: downr (${fbReason}), snaptik (${e?.message})`); }
    }
    return fail(res, fb.code >= 400 ? fb.code : 502, `${reason} Provider cadangan juga gagal: ${fbReason}`);
}

export const allInOneRoutes: Record<string, Handler> = {
    'all-in-one': handler,
    'all-in-one-downloader': handler
};
export default handler;
