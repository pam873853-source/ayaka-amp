/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * SaveTikTok.id Downloader (sumber: savetiktok.id /api/downloader.php)
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: savetiktok.id sudah tidak memakai wp-admin/admin-ajax.php (404), sekarang POST multipart ke /api/downloader.php.
 *       Hanya video TikTok (postingan foto / slideshow belum didukung situs sumber).
 *       Semua link media di hasil diubah ke server Ayaka sendiri:
 *       <baseUrl>/download/proxy?t=...&apikey=<api key kamu>
 */
import { Request, Response } from '../_types';
import { proxyUrl } from '../scrapr/_handler';

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const BASE = 'https://ayakasync-am.my.id/api/v1';
const SITE = 'https://savetiktok.id';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

type Handler = (req: Request, res: Response) => any;

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });
const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) { return fail(res, Number(e?.status) || (e?.name === 'TimeoutError' ? 504 : 502), e?.message || 'Gagal memproses video'); }
};

export async function savetiktok(url: string) {
    const form = new FormData();
    form.append('url', url);
    const r = await fetch(`${SITE}/api/downloader.php`, {
        method: 'POST',
        headers: { 'User-Agent': UA, Origin: SITE, Referer: `${SITE}/`, Accept: 'application/json, */*' },
        body: form,
        signal: AbortSignal.timeout(40000)
    });
    const j: any = await r.json().catch(() => null);
    if (!j) throw err(502, `Respon savetiktok.id tidak valid (HTTP ${r.status})`);
    if (!j.success || !(j.video_nowm || j.video_wm)) {
        throw err(404, 'Video tidak ditemukan / tidak didukung. Pastikan link video TikTok publik (postingan foto belum didukung).');
    }
    return j;
}

const safe = (s: string, ext: string) => (String(s || '').replace(/^savetiktok\.id_/, 'ayaka_') || `ayaka_tiktok.${ext}`);

// GET /download/savetiktok?url=<link TikTok>
async function handler(req: Request, res: Response) {
    const url = String(req.query.url || req.body?.url || '').trim();
    if (!url) return fail(res, 400, "Parameter 'url' diperlukan (link video TikTok).");
    if (!/^https?:\/\/([\w-]+\.)*tiktok\.com\//i.test(url)) return fail(res, 400, 'URL harus link TikTok (tiktok.com / vt.tiktok.com / vm.tiktok.com).');

    const d = await savetiktok(url);
    const r = { ...req, baseUrl: req.baseUrl || BASE };
    const ref = `${SITE}/`;
    const px = (u: any, name?: string) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? proxyUrl(r, u, ref, name) : null);
    const dur = Number(d.duration) || null;

    return res.json({
        status: true,
        creator: CREATOR,
        channel: CHANNEL,
        message: 'Sukses',
        result: {
            title: d.title || 'No Title',
            author: d.author || null,
            duration: dur ? `${dur}s` : 'N/A',
            duration_seconds: dur,
            music_title: d.music_title || null,
            media: {
                no_watermark: px(d.video_nowm, safe(d.filename_nowm, 'mp4')),
                watermark: px(d.video_wm, safe(d.filename_wm, 'mp4')),
                music: px(d.audio, safe(d.filename_audio, 'mp3')),
                cover: px(d.cover)
            },
            source: 'savetiktok.id'
        }
    });
}

export const savetiktokRoutes: Record<string, Handler> = {
    'savetiktok': wrap(handler),
    'savetiktok-id': wrap(handler)
};
export default wrap(handler);
