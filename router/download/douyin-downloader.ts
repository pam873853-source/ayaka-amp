/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Douyin Downloader (sumber: snaptik.fi /api/tiktok)
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: Support Download Story Juga (video & foto/slideshow Douyin, juga link TikTok).
 *       Semua link media di hasil diubah ke server Ayaka sendiri:
 *       <baseUrl>/download/proxy?t=...&apikey=<api key kamu>
 *       Link pendek v.douyin.com yang ditolak snaptik otomatis di-resolve ke douyin.com/video/<id> lalu dicoba ulang.
 */
import axios from 'axios';
import { Request, Response } from '../_types';
import { proxyUrl } from '../scrapr/_handler';

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const BASE = 'https://ayakasync-am.my.id/api/v1';
const SNAP = 'https://snaptik.fi';
const ENDPOINT = '/api/tiktok';
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36';
const HEADERS = {
    'Content-Type': 'application/json',
    'Origin': SNAP,
    'Referer': `${SNAP}/id/douyin-story-downloader`,
    'User-Agent': UA,
    'Sec-Ch-Ua': '"Chromium";v="139", "Not;A=Brand";v="99"',
    'Sec-Ch-Ua-Mobile': '?1',
    'Sec-Ch-Ua-Platform': '"Android"'
};

type Handler = (req: Request, res: Response) => any;

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });
const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) { return fail(res, Number(e?.status) || 502, e?.message || 'Gagal memproses video'); }
};

const SUPPORTED = /^(https?:\/\/)?([\w-]+\.)*(douyin\.com|iesdouyin\.com|tiktok\.com)\//i;

async function callSnap(url: string) {
    const r = await axios.post(`${SNAP}${ENDPOINT}`, { url }, { headers: HEADERS, timeout: 30000, validateStatus: () => true });
    return { code: r.status, data: r.data };
}

// v.douyin.com/xxx -> https://www.douyin.com/video/<id> (atau /note/<id> untuk foto)
async function expand(url: string): Promise<string | null> {
    try {
        const r = await axios.get(url, { maxRedirects: 0, timeout: 10000, validateStatus: () => true, headers: { 'User-Agent': UA } });
        const loc = String(r.headers?.location || '');
        const m = loc.match(/\/(video|note|slides)\/(\d{8,})/);
        if (m) return `https://www.douyin.com/${m[1] === 'video' ? 'video' : 'note'}/${m[2]}`;
    } catch { /* abaikan */ }
    return null;
}

export async function douyinDownload(input: string) {
    let url = String(input || '').trim();
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    if (!SUPPORTED.test(url)) throw err(400, 'URL harus link Douyin (douyin.com / v.douyin.com / iesdouyin.com) atau TikTok.');

    let { code, data } = await callSnap(url);
    if ((!data || data.status !== 'tunnel') && /v\.douyin\.com|iesdouyin\.com/i.test(url)) {
        const full = await expand(url);
        if (full) ({ code, data } = await callSnap(full));
    }
    if (!data || data.status !== 'tunnel') {
        const msg = data?.error || data?.message || `Status: ${data?.status || code}`;
        throw err(code === 404 || /not found/i.test(String(msg)) ? 404 : 502,
            /not found/i.test(String(msg)) ? 'Video tidak ditemukan (mungkin sudah dihapus / privat).' : `Gagal memproses video. ${msg}`);
    }
    return data;
}

// Durasi dari snaptik: Douyin dalam milidetik, TikTok dalam detik
const secs = (d: any) => { const n = Number(d); if (!n) return null; return n > 1000 ? Math.round(n / 1000) : n; };
const safe = (s: string) => String(s || 'douyin').replace(/[^\w.\- ()\[\]]+/g, '_').trim().slice(0, 80) || 'douyin';

// GET /download/douyin-downloader?url=<link Douyin>
async function douyin(req: Request, res: Response) {
    const input = String(req.query.url || req.body?.url || '').trim();
    if (!input) return fail(res, 400, "Parameter 'url' diperlukan (link video / story Douyin).");

    const d = await douyinDownload(input);
    const r = { ...req, baseUrl: req.baseUrl || BASE };
    const ref = `${SNAP}/`;
    const name = safe(`douyin_${d.author?.uniqueId || ''}_${d.statistics?.aweme_id || Date.now()}`.replace(/__+/g, '_'));
    const px = (u: any, file?: string) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? proxyUrl(r, u, ref, file) : null);

    const dl = d.download_link || {};
    const photos: string[] = Array.isArray(d.photos) ? d.photos.map((p: any) => (typeof p === 'string' ? p : p?.url || p?.src)).filter(Boolean) : [];
    const sec = secs(d.duration);

    return res.json({
        status: true,
        creator: CREATOR,
        channel: CHANNEL,
        message: 'Sukses',
        result: {
            type: photos.length ? 'photo' : 'video',
            title: d.title || 'No Title',
            description: d.description || '',
            artist: d.artist || d.author?.nickname || 'Unknown',
            author: d.author ? {
                nickname: d.author.nickname || null,
                username: d.author.uniqueId || null,
                signature: d.author.signature || null,
                avatar: px(d.author.avatarLarger || d.author.avatar)
            } : null,
            duration: sec ? `${sec}s` : 'N/A',
            duration_seconds: sec,
            cover: px(d.cover),
            audio: px(d.audio, `${name}.mp3`),
            download_link: {
                no_watermark: px(dl.no_watermark, `${name}.mp4`),
                no_watermark_hd: px(dl.no_watermark_hd, `${name} [HD].mp4`),
                watermark: px(dl.watermark, `${name} [WM].mp4`),
                mp3: px(dl.mp3, `${name}.mp3`)
            },
            photos: photos.map((p, i) => px(p, `${name}_${i + 1}.jpg`)),
            slideshow: px(d.download_slideshow, `${name} [slideshow].mp4`),
            statistics: d.statistics || {},
            source: d.extract_source || 'web'
        }
    });
}

export const douyinDownloaderRoutes: Record<string, Handler> = {
    'douyin-downloader': wrap(douyin)
};
export default wrap(douyin);
