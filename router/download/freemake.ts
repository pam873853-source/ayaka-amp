/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Freemake YouTube Downloader (sumber: m.freemake.com/free_video_downloader_keen)
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: Tool online Freemake hanya menerima link / ID video YouTube.
 *       Semua link download di hasil diubah ke server Ayaka sendiri:
 *       <baseUrl>/download/proxy?t=...&apikey=<api key kamu>
 *       (URL googlevideo terikat IP, jadi di-stream lewat server Ayaka).
 *       Freemake kadang membalas "Failed" untuk video yang belum di-cache -> dicoba ulang otomatis.
 */
import crypto from 'node:crypto';
import { Request, Response } from '../_types';
import { proxyUrl } from '../scrapr/_handler';

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const BASE = 'https://ayakasync-am.my.id/api/v1';
const PAGE_URL = 'https://m.freemake.com/free_video_downloader_keen/';
const API_BASE = 'https://downloader.freemake.com/';
const USER_AGENT = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36';
const STEPS = ['fwd1', 'fwd2'];
const ROUNDS = 3;          // putaran retry (fwd1 -> fwd2) bila Freemake membalas "Failed"
const RETRY_DELAY = 2500;  // jeda antar putaran (ms)
const TOTAL_MS = 50000;    // batas total (Vercel maxDuration 60 detik)

type Handler = (req: Request, res: Response) => any;

let countryCache: string | null = null;

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) { return fail(res, Number(e?.status) || (e?.name === 'TimeoutError' ? 504 : 502), e?.message || 'Gagal memproses video'); }
};

export function videoId(input: any): string | null {
    const text = String(input || '').trim();
    if (/^[\w-]{11}$/.test(text)) return text;
    let url: URL;
    try { url = new URL(text); } catch { return null; }
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
        const id = url.pathname.split('/').filter(Boolean)[0] || '';
        return /^[\w-]{11}$/.test(id) ? id : null;
    }
    if (host !== 'youtube.com' && host !== 'm.youtube.com' && host !== 'music.youtube.com') return null;
    const fromQuery = url.searchParams.get('v');
    if (fromQuery && /^[\w-]{11}$/.test(fromQuery)) return fromQuery;
    const parts = url.pathname.split('/').filter(Boolean);
    if (['embed', 'e', 'shorts', 'live', 'v'].includes(parts[0]) && /^[\w-]{11}$/.test(parts[1] || '')) return parts[1];
    return null;
}

export const FORMATS = [
    { format: 'MP4', quality: '2160p', label: 'MP4 Ultra HD 4K' },
    { format: 'MP4', quality: '1440p', label: 'MP4 HD 1440p' },
    { format: 'MP4', quality: '1080p', label: 'MP4 HD 1080p' },
    { format: 'MP4', quality: '720p', label: 'MP4 HD 720p' },
    { format: 'MP4', quality: '480p', label: 'MP4 480p' },
    { format: 'MP4', quality: '360p', label: 'MP4 360p' },
    { format: 'WebM', quality: '360p', label: 'WebM 360p' },
    { format: 'FLV', quality: '240p', label: 'FLV 240p' },
    { format: '3GP', quality: '240p', label: '3GP 240p' },
    { format: 'MP4', quality: '180p', label: 'MP4 180p' },
    { format: '3GP', quality: '180p', label: '3GP 180p' },
];

async function country(): Promise<string> {
    if (countryCache) return countryCache;
    try {
        const r = await fetch(PAGE_URL, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(10000) });
        const html = await r.text();
        countryCache = (html.match(/data-country-code="([A-Z]{2})"/) || [])[1] || 'US';
    } catch {
        countryCache = 'US';
    }
    return countryCache;
}

function mapQuality(item: any) {
    const info = item.qualityInfo || {};
    const isAudio = info.type === 3;
    const hasAudio = isAudio || info.type === 2; // type 2 = video + audio (muxed), 1 = video saja, 3 = audio saja
    return {
        itag: info.itag ?? null,
        type: isAudio ? 'audio' : 'video',
        has_audio: hasAudio,
        has_video: !isAudio,
        format: String(info.format || '').toUpperCase() || null,
        quality: info.qualityLabel || (isAudio && info.audioBitrate ? `${info.audioBitrate}kbps` : null),
        audio_bitrate: info.audioBitrate || null,
        size_bytes: item.length ?? null,
        is_dash: Boolean(item.isDash),
        has_hls: Boolean(item.hasHls),
        source_url: item.url as string,
    };
}

async function fetchInfo(id: string, step: string, attempt: number, cc: string, timeoutMs: number) {
    const headers: Record<string, string> = {
        'User-Agent': USER_AGENT,
        Referer: PAGE_URL,
        Accept: 'application/json',
        'X-Analytics-Header': 'UA-18256617-1',
        'X-CF-Country': cc,
        'X-User-Browser': 'Chrome',
        'X-User-Platform': 'Linux',
        'X-User-Id': '',
        'X-Session-Id': '-1',
        'X-Request-Attempt': String(attempt),
        'X-Remote-Host': 'm.freemake.com',
        'X-Processing-Id': crypto.randomUUID(),
        'X-Requested-With': 'XMLHttpRequest',
    };
    const url = `${API_BASE}api/VideoInfo/${id}/CascadeSteps/${step}?atn=${attempt}`;
    let r: globalThis.Response;
    try {
        r = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
    } catch (e: any) {
        throw err(502, `Freemake API tidak terjangkau: ${e?.message || e}`);
    }
    if (!r.ok) throw err(r.status === 404 ? 404 : 502, `Freemake API membalas HTTP ${r.status}`);
    return r.json() as Promise<any>;
}

// Resolve video: fwd1 -> fwd2, diulang beberapa putaran (Freemake butuh waktu memproses video baru)
export async function resolve(input: string, opts: { step?: string; country?: string } = {}) {
    const id = videoId(input);
    if (!id) throw err(400, 'Hanya link atau ID video YouTube yang didukung tool online Freemake');
    const steps = opts.step ? [opts.step] : STEPS;
    const first = opts.country || await country();
    // Video yang belum di-cache Freemake sering "Failed" untuk negara selain US -> putaran berikutnya pakai US
    const ccOf = (round: number) => (round === 0 ? first : 'US');
    const started = Date.now();
    let last = 'Freemake gagal resolve video ini';
    for (let round = 0; round < ROUNDS; round++) {
        if (round) await sleep(RETRY_DELAY);
        for (const step of steps) {
            const left = TOTAL_MS - (Date.now() - started);
            if (left < 3000) throw err(504, `${last} (waktu habis)`);
            const data = await fetchInfo(id, step, round, ccOf(round), Math.min(20000, left));
            if (data?.videoId !== id) { last = 'Respons Freemake tidak cocok dengan video yang diminta'; continue; }
            const qualities = (data.qualities || []).filter((q: any) => q?.url).map(mapQuality);
            if (data.status !== 'Success' || !qualities.length) {
                last = `Freemake gagal resolve video ini (status: ${data.status || 'unknown'})`;
                continue;
            }
            const meta = data.metaInfo || {};
            return {
                video_id: id,
                title: meta.title || null,
                duration_seconds: meta.duration ?? null,
                is_live: Boolean(meta.isLive),
                category: meta.category || null,
                thumbnail: meta.thumbnailUrls?.hq || meta.thumbnailUrls?.mq || meta.thumbnailUrls?.default || null,
                step,
                attempt: round + 1,
                expires_in_seconds: meta.expires ?? null,
                qualities,
            };
        }
    }
    throw err(502, last);
}

// Cek apakah link googlevideo bisa diambil dari server Ayaka (sebagian link Freemake terkunci ke IP proxy Freemake -> 403)
async function checkPlayable(u: string): Promise<boolean> {
    try {
        const r = await fetch(u, { headers: { 'User-Agent': USER_AGENT, Range: 'bytes=0-0' }, signal: AbortSignal.timeout(6000) });
        try { await r.body?.cancel(); } catch { /* abaikan */ }
        return r.ok || r.status === 206;
    } catch {
        return false;
    }
}

type Quality = ReturnType<typeof mapQuality> & { playable?: boolean };

function pick(qualities: Quality[], quality: string) {
    const wanted = String(quality || '').trim().toLowerCase();
    const audio = qualities.filter((q) => q.type === 'audio');
    const video = qualities.filter((q) => q.type === 'video');
    if (!wanted) {
        const ok = qualities.filter((q) => q.playable);
        return ok.find((q) => q.type === 'video' && q.has_audio) || ok.find((q) => q.type === 'video') || ok[0]
            || video.find((q) => q.has_audio) || video[0] || audio[0] || null;
    }
    if (['audio', 'mp3', 'm4a'].includes(wanted) || wanted.endsWith('kbps')) {
        return audio.find((q) => q.quality?.toLowerCase() === wanted) || audio[0] || null;
    }
    const want = /^\d+$/.test(wanted) ? `${wanted}p` : wanted;
    const v = video.filter((q) => q.quality?.toLowerCase() === want);
    const found = v.find((q) => q.has_audio) || v[0];
    if (!found) throw err(404, `Kualitas ${quality} tidak tersedia; tersedia: ${video.map((q) => q.quality).join(', ') || '-'}${audio.length ? ', audio' : ''}`);
    return found;
}

const safe = (s: string) => String(s || 'video').replace(/[^\w.\- ()\[\]]+/g, '_').trim().slice(0, 100) || 'video';
const extOf = (q: Quality) => (q.format || (q.type === 'audio' ? 'M4A' : 'MP4')).toLowerCase();

// Link download lewat server Ayaka sendiri (base URL + API key pemanggil)
function linkOf(req: Request, title: string, q: Quality) {
    const name = `${safe(title)} [${q.quality || q.itag}].${q.type === 'audio' && q.format === 'MP4' ? 'm4a' : extOf(q)}`;
    const { source_url, ...rest } = q;
    return { ...rest, filename: name, url: proxyUrl({ ...req, baseUrl: req.baseUrl || BASE }, source_url, 'https://www.youtube.com/', name) };
}

// GET /download/freemake?url=<link YouTube>&quality=<720p|360p|audio|...>
async function freemake(req: Request, res: Response) {
    const input = String(req.query.url || req.body?.url || req.query.id || req.body?.id || '').trim();
    if (!input) return fail(res, 400, "Parameter 'url' diperlukan (link atau ID video YouTube).");
    const quality = String(req.query.quality || req.body?.quality || '').trim();
    const step = String(req.query.step || req.body?.step || '').trim().toLowerCase();
    if (step && !STEPS.includes(step)) return fail(res, 400, `step tidak dikenal. Pilihan: ${STEPS.join(', ')}`);

    const r = await resolve(input, { step: step || undefined });
    const checked: Quality[] = await Promise.all(r.qualities.map(async (q) => ({ ...q, playable: await checkPlayable(q.source_url) })));
    const qualities = checked.map((q) => linkOf(req, r.title || r.video_id, q));
    const best = pick(checked, quality);
    const download = best ? linkOf(req, r.title || r.video_id, best) : null;
    const playableCount = checked.filter((q) => q.playable).length;

    return res.json({
        status: true,
        creator: CREATOR,
        channel: CHANNEL,
        message: playableCount
            ? `Berhasil (Freemake via ${r.step}, percobaan ${r.attempt})`
            : `Info video berhasil diambil (Freemake via ${r.step}), tetapi link dari Freemake terkunci ke IP proxy Freemake (playable=false). Coba lagi nanti atau gunakan /download/aio.`,
        result: {
            platform: 'youtube',
            source: 'freemake',
            video_id: r.video_id,
            title: r.title,
            duration_seconds: r.duration_seconds,
            is_live: r.is_live,
            category: r.category,
            thumbnail: r.thumbnail,
            expires_in_seconds: r.expires_in_seconds,
            playable_count: playableCount,
            download,
            qualities,
            note: 'Link download lewat server Ayaka (proxy). playable=true berarti link sudah dicek bisa diunduh dari server Ayaka; playable=false berarti link terkunci ke IP proxy Freemake. Kualitas DASH berupa video tanpa suara (has_audio=false), audio tersedia terpisah. Link berlaku beberapa jam.',
        },
    });
}

// GET /download/freemake/formats
async function freemakeFormats(_req: Request, res: Response) {
    return res.json({
        status: true,
        creator: CREATOR,
        channel: CHANNEL,
        message: 'Daftar format Freemake',
        result: {
            platforms: [{ id: 'youtube', name: 'YouTube', live: true, note: 'Tool online Freemake hanya menerima link YouTube; klaim 10.000 situs adalah aplikasi desktop Freemake' }],
            formats: FORMATS,
        },
    });
}

export const freemakeRoutes: Record<string, Handler> = {
    freemake: wrap(freemake),
    'freemake/formats': wrap(freemakeFormats),
};
