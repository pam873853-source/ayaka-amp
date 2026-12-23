/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * PineDrama Home, Discover, Search, Detail, Episodes, Recommend & Download
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Base: https://play.google.com/store/apps/details?id=com.ss.android.ttmd.video (api.tiktokv.com)
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: ID collection / video PineDrama > 16 digit -> dibaca sebagai string (JSON aman, tidak terpotong).
 *       Endpoint video_by_ids kadang membalas 503 -> otomatis dicoba ulang.
 *       Semua link media (cover, video) diubah ke server Ayaka sendiri:
 *       <baseUrl>/download/proxy?t=...&apikey=<api key kamu>
 */
import { Request, Response } from '../_types';
import { proxyUrl } from '../scrapr/_handler';

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const BASE = 'https://ayakasync-am.my.id/api/v1';
const API = 'https://api.tiktokv.com';
const UA = 'com.ss.android.ttmd.video/482040 (Linux; U; Android 13; en_US; Pixel 7; Build/TQ3A; Cronet/TTNetVersion:abc)';

type Handler = (req: Request, res: Response) => any;
type Flags = { lang?: string; region?: string };

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });
const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) { return fail(res, Number(e?.status) || (e?.name === 'TimeoutError' ? 504 : 502), e?.message || 'Gagal memproses PineDrama'); }
};
const send = (res: Response, result: any) => res.json({ status: true, creator: CREATOR, channel: CHANNEL, message: 'Sukses', result });

const q = (req: Request, ...keys: string[]) => {
    for (const k of keys) { const v = req.query?.[k] ?? req.body?.[k]; if (v !== undefined && v !== null && String(v).trim()) return String(v).trim(); }
    return '';
};
const flagsOf = (req: Request): Flags => ({ lang: q(req, 'lang') || 'en', region: (q(req, 'region') || 'US').toUpperCase() });

const commonParams = (f: Flags) => ({
    aid: '1233', app_name: 'musical_ly', version_name: '48.2.4', version_code: '482040',
    device_platform: 'android', os_version: '13',
    language: f.lang || 'en', region: f.region || 'US', sys_region: f.region || 'US', app_language: f.lang || 'en',
    channel: 'googleplay'
});

// Angka >= 16 digit dijadikan string supaya ID tidak rusak oleh JSON.parse
function parseJson(text: string) {
    const raw = String(text);
    let out = '', inStr = false, esc = false;
    for (let i = 0; i < raw.length; i++) {
        const c = raw[i];
        if (inStr) { out += c; if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
        if (c === '"') { inStr = true; out += c; continue; }
        if (c >= '0' && c <= '9') {
            let end = i; while (end < raw.length && raw[end] >= '0' && raw[end] <= '9') end++;
            const num = raw.slice(i, end);
            out += num.length >= 16 ? `"${num}"` : num;
            i = end - 1; continue;
        }
        out += c;
    }
    return JSON.parse(out);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function call(method: 'GET' | 'POST', path: string, f: Flags, extra?: Record<string, string>, body?: string) {
    const url = new URL(API + path);
    for (const [k, v] of Object.entries({ ...commonParams(f), ...(extra || {}) })) url.searchParams.set(k, v);
    let r: globalThis.Response | null = null, text = '';
    for (let attempt = 0; attempt < 5; attempt++) {
        r = await fetch(url, {
            method,
            headers: { 'User-Agent': UA, Accept: 'application/json', 'Accept-Language': 'en-US,en;q=0.9', ...(body ? { 'Content-Type': 'application/json' } : {}) },
            body,
            signal: AbortSignal.timeout(20000)
        });
        text = await r.text();
        if (r.status !== 503 && r.status !== 429) break;
        await sleep(700 * (attempt + 1));
    }
    if (!r || r.status !== 200) throw err(502, `HTTP ${r?.status} dari PineDrama, coba lagi sebentar`);
    if (!text) throw err(502, 'Respon PineDrama kosong');
    const d = parseJson(text);
    if (d.status_code !== 0 || d.status_msg === "url doesn't match") throw err(502, d.status_msg || 'Request PineDrama gagal');
    return d;
}

const firstUrl = (o: any): string => (o && Array.isArray(o.url_list) ? o.url_list[0] || '' : '');
const px = (req: Request, u: string, name?: string) =>
    (u && /^https?:\/\//i.test(u) ? proxyUrl({ ...req, baseUrl: req.baseUrl || BASE }, u, undefined, name) : null);

const mapCollection = (req: Request, it: any) => {
    const tags = (it.theme_tag_list || []).map((t: any) => t.name).filter(Boolean);
    const o: any = {
        collection_id: String(it.collection_id_str || it.collection_id || ''),
        title: it.title || it.name || '',
        cover: px(req, firstUrl(it.cover)),
        total_episodes: it.num_videos || 0,
        watched: it.num_watched || 0,
        limited_free: Boolean(it.is_limited_free)
    };
    if (tags.length) o.tags = tags;
    if (it.categories) o.categories = it.categories;
    if (Array.isArray(it.full_video_ids) && it.full_video_ids.length) o.first_video_id = String(it.full_video_ids[0]);
    return o;
};

const fetchHome = (f: Flags) => call('GET', '/tiktok/v1/paid_content/mini_drama/guest_landing', f);
const fetchDiscover = (cursor: string, f: Flags) =>
    call('POST', '/tiktok/md/mini_drama/category_filter/v1/', f, undefined, JSON.stringify(cursor ? { cursor } : {}));
const fetchEpisodes = (id: string, f: Flags) => call('GET', '/tiktok/md/collection/episode_panel/v1/', f, { collection_id: id });
async function fetchVideo(videoId: string, f: Flags) {
    const d = await call('POST', '/tiktok/v1/paid_content/mini_drama/video_by_ids', f, undefined, `{"video_ids":[${videoId}]}`);
    const it = (d.video_list || [])[0];
    if (!it || !it.video || !it.video.aweme) throw err(404, 'Video tidak ditemukan');
    return it;
}

const collectionId = (req: Request) => {
    const id = q(req, 'id', 'collection_id').split(/\s+/)[0];
    if (!/^\d{10,}$/.test(id)) throw err(400, "Parameter 'id' diperlukan (collection_id PineDrama, ambil dari home / discover / search).");
    return id;
};

const mapEpisode = (e: any) => ({
    episode: e.num,
    video_id: String(e.video_id),
    paid: Boolean(e.is_paid),
    limited_free: Boolean(e.is_limited_free),
    intro: Boolean(e.is_intro)
});

// GET /download/pinedrama/home
async function home(req: Request, res: Response) {
    const d = await fetchHome(flagsOf(req));
    const list = (d.collections || []).map((x: any) => mapCollection(req, x));
    if (!list.length) throw err(404, 'Home PineDrama kosong');
    return send(res, { total: list.length, collections: list });
}

// GET /download/pinedrama/discover?cursor=
async function discover(req: Request, res: Response) {
    const d = await fetchDiscover(q(req, 'cursor'), flagsOf(req));
    const list = (d.collections || []).map((x: any) => mapCollection(req, x));
    if (!list.length) throw err(404, 'Discover PineDrama kosong');
    const filters = (d.category_filter_lists || []).map((g: any) =>
        (g.category_filters || []).map((c: any) => ({ id: String(c.category_id), name: c.name, name_en: c.name_en })));
    return send(res, { total: list.length, cursor: String(d.cursor || ''), has_more: Boolean(d.has_more), filters, collections: list });
}

// GET /download/pinedrama/search?q=&pages=
async function search(req: Request, res: Response) {
    const keyword = q(req, 'q', 'query', 'keyword');
    if (!keyword) return fail(res, 400, "Parameter 'q' diperlukan (judul / genre drama).");
    const f = flagsOf(req);
    const pages = Math.min(Math.max(parseInt(q(req, 'pages') || '6', 10) || 6, 1), 15);
    const needle = keyword.toLowerCase();
    const seen = new Set<string>();
    const out: any[] = [];
    let cursor = '', scanned = 0;
    for (let p = 0; p < pages; p++) {
        const d = await fetchDiscover(cursor, f);
        for (const raw of d.collections || []) {
            scanned++;
            const hay = [raw.title, raw.name, raw.categories, ...(raw.theme_tag_list || []).map((t: any) => t.name)].join(' ').toLowerCase();
            const it = mapCollection(req, raw);
            if (hay.includes(needle) && !seen.has(it.collection_id)) { seen.add(it.collection_id); out.push(it); }
        }
        cursor = String(d.cursor || '');
        if (!d.has_more || !cursor) break;
    }
    const sug = await call('GET', '/aweme/v1/search/sug/', f, { keyword }).catch(() => ({} as any));
    const suggestions = (sug.sug_list || []).map((s: any) => s.content).filter(Boolean);
    return send(res, { keyword, total: out.length, scanned, suggestions, collections: out });
}

// GET /download/pinedrama/detail?id=
async function detail(req: Request, res: Response) {
    const id = collectionId(req);
    const f = flagsOf(req);
    const eps = (await fetchEpisodes(id, f)).episode_list || [];
    if (!eps.length) throw err(404, 'Episode tidak ditemukan');
    const aw = (await fetchVideo(String(eps[0].video_id), f)).video.aweme;
    const info = aw.paid_content_info || {};
    return send(res, {
        collection_id: id,
        title: info.collection_name || aw.desc || '',
        author: aw.author?.nickname || '',
        username: aw.author?.unique_id || '',
        cover: px(req, firstUrl(aw.video?.cover)),
        total_episodes: eps.length,
        free_episodes: eps.filter((e: any) => !e.is_paid).length,
        paid_episodes: eps.filter((e: any) => e.is_paid).length,
        statistics: {
            play: aw.statistics?.play_count ?? null,
            like: aw.statistics?.digg_count ?? null,
            comment: aw.statistics?.comment_count ?? null,
            share: aw.statistics?.share_count ?? null,
            collect: aw.statistics?.collect_count ?? null
        },
        episodes: eps.map(mapEpisode)
    });
}

// GET /download/pinedrama/episodes?id=
async function episodes(req: Request, res: Response) {
    const id = collectionId(req);
    const eps = ((await fetchEpisodes(id, flagsOf(req))).episode_list || []).map(mapEpisode);
    if (!eps.length) throw err(404, 'Episode tidak ditemukan');
    return send(res, { collection_id: id, total: eps.length, episodes: eps });
}

// GET /download/pinedrama/recommend?id=
async function recommend(req: Request, res: Response) {
    const id = collectionId(req);
    const d = await call('GET', '/tiktok/md/collection/recommend/v1/', flagsOf(req), { collection_id: id });
    const list = (d.recommend_list || []).map((x: any) => mapCollection(req, x));
    if (!list.length) throw err(404, 'Rekomendasi kosong');
    return send(res, { collection_id: id, total: list.length, collections: list });
}

// GET /download/pinedrama?id=&episode=1
async function download(req: Request, res: Response) {
    const id = collectionId(req);
    const num = parseInt(q(req, 'episode', 'ep') || '1', 10);
    if (!num || num < 1) return fail(res, 400, "Parameter 'episode' harus angka (mulai dari 1).");
    const f = flagsOf(req);
    const eps = (await fetchEpisodes(id, f)).episode_list || [];
    const ep = eps.find((e: any) => Number(e.num) === num);
    if (!ep) throw err(404, `Episode ${num} tidak ditemukan (total ${eps.length} episode)`);
    if (ep.is_paid) throw err(403, `Episode ${num} berbayar (terkunci), tidak bisa diunduh`);
    const it = await fetchVideo(String(ep.video_id), f);
    const aw = it.video.aweme;
    const v = aw.video || {};
    const info = aw.paid_content_info || {};
    const play = firstUrl(v.play_addr), dl = firstUrl(v.download_addr), nowm = firstUrl(v.download_no_watermark_addr);
    if (!play && !dl && !nowm) throw err(404, 'URL video kosong');
    const title = info.collection_name || aw.desc || 'pinedrama';
    const base = `ayaka_pinedrama_${String(title).replace(/[^\w]+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || id}_ep${num}`;
    const durMs = Number(v.duration || it.video.video_duration || 0);
    const durS = durMs > 1000 ? Math.round(durMs / 1000) : durMs;
    return send(res, {
        collection_id: id,
        title,
        episode: num,
        total_episodes: eps.length,
        video_id: String(ep.video_id),
        author: aw.author?.nickname || '',
        username: aw.author?.unique_id || '',
        duration: durS ? `${durS}s` : 'N/A',
        duration_seconds: durS || null,
        width: v.width || 0,
        height: v.height || 0,
        ratio: v.ratio || '',
        media: {
            video: px(req, nowm || play || dl, `${base}.mp4`),
            play: px(req, play, `${base}.mp4`),
            download: px(req, dl, `${base}_wm.mp4`),
            cover: px(req, firstUrl(v.cover), `${base}.jpg`)
        },
        source: 'pinedrama'
    });
}

export const pinedramaRoutes: Record<string, Handler> = {
    'pinedrama': wrap(download),
    'pinedrama/download': wrap(download),
    'pinedrama/home': wrap(home),
    'pinedrama/discover': wrap(discover),
    'pinedrama/search': wrap(search),
    'pinedrama/detail': wrap(detail),
    'pinedrama/episodes': wrap(episodes),
    'pinedrama/recommend': wrap(recommend)
};
export default wrap(download);
