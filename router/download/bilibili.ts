/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Bilibili Downloader
 * Creator: t.me/OlpiEditz
 * RestApis: ayakasync-am.my.id
 * Note: Stream Langsung & HD 1080p
 */
import { Request, Response } from '../_types';

const API = 'https://xapi.peanutdl.com/beibei';
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36';
// Video bilivideo wajib header Referer bilibili + User-Agent, kalau tidak 403 -> dialirkan lewat server Ayaka
const MEDIA_HEADERS = { Referer: 'https://www.bilibili.com/', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' };
const BILI_RE = /^https?:\/\/((www|m)\.)?(bilibili\.(com|tv)|b23\.tv)\//i;
const MEDIA_RE = /^https:\/\/[a-z0-9.-]+\.(bilivideo\.(com|cn)|akamaized\.net|hdslb\.com)\//i;
const fail = (res: Response, code: number, message: string) => res.status(code).json({ status: false, message });

async function fetchBeibei(url: string) {
    const r = await fetch(API, {
        method: 'POST',
        headers: {
            Accept: 'application/json, text/plain, */*',
            'Content-Type': 'application/json',
            Origin: 'https://peanutdl.com',
            Referer: 'https://peanutdl.com/',
            'User-Agent': UA,
            'Sec-Ch-Ua': '"Chromium";v="139", "Not;A=Brand";v="99"',
            'Sec-Ch-Ua-Mobile': '?1',
            'Sec-Ch-Ua-Platform': '"Android"'
        },
        body: JSON.stringify({ api: 'BEIBEI', captcha: '', captcha_code: '', captcha_id: '', captcha_type: 'disabled', id: '', turnstile_token: '', url }),
        signal: AbortSignal.timeout(30000)
    });
    const data: any = await r.json().catch(() => null);
    if (!data) throw new Error(`peanutdl HTTP ${r.status}`);
    if (data.status !== 0 || !data.info) throw new Error(/empty/i.test(data.message || '') ? 'Video tidak ditemukan' : (data.message || 'Gagal memproses URL Bilibili'));
    return data;
}

const toNum = (v: any) => (v == null || v === '' ? null : Number(v));

function streamUrl(req: Request, source: string, type: string, id?: string) {
    const p = new URLSearchParams({ url: source, type });
    if (id) p.set('id', id);
    if (req.apiKey) p.set('apikey', req.apiKey);
    return `${req.baseUrl || 'https://ayakasync-am.my.id/api/v1'}/download/bilibili/stream?${p.toString()}`;
}

// Cari direct link sesuai type: mp4 (video+audio HD), video (DASH tanpa suara), audio (DASH)
function pickDirect(data: any, type: string, id?: string) {
    if (type === 'mp4') return data.mp4?.player_url || null;
    const list = (type === 'audio' ? data.video_audio?.Array_Audio : data.video_audio?.Array_Video) || [];
    const item = id ? list.find((x: any) => String(x.id) === id) : list[0];
    return item?.info_base_url || null;
}

// GET /api/v1/download/bilibili?url=<link bilibili>
export default async function bilibili(req: Request, res: Response) {
    const url = String(req.query.url || req.body?.url || '').trim();
    if (!url) return fail(res, 400, "Parameter 'url' diperlukan.");
    if (!BILI_RE.test(url)) return fail(res, 400, 'URL Bilibili tidak valid (contoh: https://www.bilibili.com/video/BV1EG4y1p7BD)');
    try {
        const d = await fetchBeibei(url);
        const i = d.info;
        const mp4 = d.mp4?.player_url ? {
            quality: d.mp4.info_description || 'HD',
            size: toNum(d.mp4.info_size),
            duration_ms: toNum(d.mp4.info_length),
            stream_url: streamUrl(req, url, 'mp4'),
            direct_url: d.mp4.player_url
        } : null;
        const videos = (d.video_audio?.Array_Video || []).map((v: any) => ({
            id: String(v.id), title: v.title || '', codecs: v.codecs || '', bandwidth: toNum(v.bandwidth),
            stream_url: streamUrl(req, url, 'video', String(v.id)), direct_url: v.info_base_url
        }));
        const audios = (d.video_audio?.Array_Audio || []).map((a: any) => ({
            id: String(a.id), title: a.title || '', codecs: a.codecs || '', bandwidth: toNum(a.bandwidth),
            stream_url: streamUrl(req, url, 'audio', String(a.id)), direct_url: a.info_base_url
        }));
        if (!mp4 && !videos.length) throw new Error('Link video tidak ditemukan');
        return res.json({
            status: true,
            message: 'Berhasil mengambil video Bilibili',
            result: {
                bvid: i.Bvid || '', aid: i.Aid || '', cid: i.Cid || '',
                title: i.Title || i.Titlep || '',
                description: i.Desc2 || '',
                author: i.Name || '',
                thumbnail: String(i.Pic || '').replace(/^http:/, 'https:'),
                published: i.Time || '',
                download: mp4,
                videos,
                audios,
                note: 'direct_url wajib header Referer bilibili (403 jika dibuka langsung). Pakai stream_url untuk putar / download langsung. Track "videos" tanpa suara, gabungkan dengan "audios".',
                source: url
            }
        });
    } catch (e: any) {
        const msg = e?.name === 'TimeoutError' ? 'timeout' : (e?.message || String(e));
        return fail(res, /tidak ditemukan/.test(msg) ? 404 : 502, 'Gagal mengambil video Bilibili: ' + msg);
    }
}

// GET /api/v1/download/bilibili/stream?url=<link bilibili>&type=mp4|video|audio&id=<id kualitas>
// atau  ?src=<direct link bilivideo>
export async function bilibiliStream(req: Request, res: Response) {
    const src = String(req.query.src || '').trim();
    const url = String(req.query.url || '').trim();
    const type = ['mp4', 'video', 'audio'].includes(String(req.query.type)) ? String(req.query.type) : 'mp4';
    const id = req.query.id ? String(req.query.id) : undefined;
    try {
        let direct = src;
        let name = 'bilibili';
        if (!direct) {
            if (!url || !BILI_RE.test(url)) return fail(res, 400, "Parameter 'url' (link Bilibili) atau 'src' (direct link bilivideo) diperlukan.");
            const d = await fetchBeibei(url);
            direct = pickDirect(d, type, id);
            name = d.info?.Bvid || name;
            if (!direct) return fail(res, 404, `Media type '${type}'${id ? ` id ${id}` : ''} tidak ditemukan`);
        }
        if (!MEDIA_RE.test(direct)) return fail(res, 400, 'src harus direct link dari bilivideo.com');
        if (!res.stream) return fail(res, 500, 'Streaming tidak didukung server');
        const range = String(req.headers?.range || '');
        const media = await fetch(direct, { headers: { ...MEDIA_HEADERS, ...(range ? { Range: range } : {}) } });
        if (!media.ok) return fail(res, 502, `Media HTTP ${media.status} (link mungkin sudah kedaluwarsa, ambil ulang dari endpoint download)`);
        const ext = type === 'audio' ? 'm4a' : 'mp4';
        const h: Record<string, string> = {
            'Content-Type': type === 'audio' ? 'audio/mp4' : 'video/mp4',
            'Content-Disposition': `inline; filename="${name}${type === 'mp4' ? '' : '-' + type + (id ? '-' + id : '')}.${ext}"`,
            'Accept-Ranges': 'bytes'
        };
        for (const k of ['content-length', 'content-range']) { const v = media.headers.get(k); if (v) h[k] = v; }
        return await res.stream(media.body as any, media.status, h);
    } catch (e: any) {
        return fail(res, 500, e?.message || 'Gagal streaming video Bilibili');
    }
}
