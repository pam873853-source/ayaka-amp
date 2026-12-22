/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * TikTok Search Video
 * Creator: t.me/AyakaSync
 * RestApis: ayakasync-am.my.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: Cari video TikTok berdasarkan kata kunci (sumber getdl.space, cadangan tikwm & nexray)
 */
import { Request, Response } from '../_types';

const fail = (res: Response, code: number, message: string) => res.status(code).json({ status: false, message });

const GETDL = 'https://getdl.space';
const TIKWM = 'https://www.tikwm.com';
const NEXRAY = 'https://api.nexray.eu.cc';
const HEADERS: Record<string, string> = {
    'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36',
    'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
    Referer: 'https://getdl.space/id/search/tiktok',
    Origin: 'https://getdl.space',
};

type Video = {
    id: string | null;
    title: string;
    author: string | null;
    duration: number;
    play_url: string | null;
    cover_url: string | null;
    created_at: number | null;
};

const num = (v: any) => (v === undefined || v === null || v === '' ? 0 : Number(v) || 0);

function cookieOf(r: globalThis.Response) {
    const list: string[] = (r.headers as any).getSetCookie?.() || [];
    return list.map((c) => c.split(';')[0]).join('; ');
}

// Sumber utama: getdl.space (session -> search, cookie dibawa manual)
async function searchGetdl(query: string, count: number, region: string) {
    const s = await fetch(`${GETDL}/api/session`, { headers: HEADERS, signal: AbortSignal.timeout(15000) });
    const sj: any = await s.json().catch(() => null);
    if (!s.ok || !sj?.success || !sj.sessionId) throw new Error(`getdl session gagal (HTTP ${s.status})`);
    const cookie = cookieOf(s);

    const r = await fetch(`${GETDL}/api/search/tiktok`, {
        method: 'POST',
        headers: { ...HEADERS, 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) },
        body: JSON.stringify({ query, count, cursor: 0, region, sessionId: sj.sessionId, sortType: 0 }),
        signal: AbortSignal.timeout(15000),
    });
    const j: any = await r.json().catch(() => null);
    if (!r.ok || !j?.success || !j.data) throw new Error(j?.message || `getdl search gagal (HTTP ${r.status})`);

    const videos: Video[] = (j.data.videos || []).map((v: any) => ({
        id: v.id ? String(v.id) : v.videoId ? String(v.videoId) : null,
        title: v.title || '',
        author: v.author?.uniqueId || v.author?.username || (typeof v.author === 'string' ? v.author : null),
        duration: num(v.duration),
        play_url: v.playUrl || null,
        cover_url: v.cover || null,
        created_at: v.createdAt ? new Date(v.createdAt).getTime() : null,
    }));
    return { source: 'getdl', total: num(j.data.totalResults) || videos.length, has_more: !!j.data.hasMore, videos };
}

// Cadangan: tikwm feed search
async function searchTikwm(query: string, count: number, region: string) {
    const body = new URLSearchParams({ keywords: query, count: String(count), cursor: '0', HD: '1', region });
    const r = await fetch(`${TIKWM}/api/feed/search`, {
        method: 'POST',
        headers: { 'User-Agent': HEADERS['User-Agent'], 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
        signal: AbortSignal.timeout(15000),
    });
    const j: any = await r.json().catch(() => null);
    if (!r.ok || !j || j.code !== 0 || !j.data) throw new Error(j?.msg || `tikwm gagal (HTTP ${r.status})`);
    const abs = (u: string) => (u && u.startsWith('/') ? TIKWM + u : u || null);
    const videos: Video[] = (j.data.videos || []).map((v: any) => ({
        id: v.video_id ? String(v.video_id) : null,
        title: v.title || '',
        author: v.author?.unique_id || null,
        duration: num(v.duration),
        play_url: abs(v.play),
        cover_url: abs(v.cover),
        created_at: v.create_time ? num(v.create_time) * 1000 : null,
    }));
    return { source: 'tikwm', total: videos.length, has_more: !!j.data.hasMore, videos };
}

// Cadangan ke-2: nexray (getdl kini wajib fingerprint browser & tikwm diblokir Cloudflare untuk IP server)
function nexrayTime(t: any) {
    const m = String(t || '').match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2})$/);
    return m ? Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +m[6]) : null;
}
async function searchNexray(query: string, count: number, _region: string) {
    const r = await fetch(`${NEXRAY}/search/tiktok?q=${encodeURIComponent(query)}`, {
        headers: { 'User-Agent': HEADERS['User-Agent'], Accept: 'application/json' },
        signal: AbortSignal.timeout(30000),
    });
    const j: any = await r.json().catch(() => null);
    if (!r.ok || !j?.status || !Array.isArray(j.result)) throw new Error(`nexray gagal (HTTP ${r.status})`);
    const videos: Video[] = j.result.map((v: any) => ({
        id: v.id ? String(v.id) : null,
        title: v.title || '',
        author: v.author?.nickname || v.author?.unique_id || null,
        duration: num(String(v.duration || '').replace(/\D+/g, '')),
        play_url: v.data || null,
        cover_url: v.cover || null,
        created_at: nexrayTime(v.taken_at),
    }));
    return { source: 'nexray', total: videos.length, has_more: videos.length >= count, videos };
}

export default async function tiktokSearch(req: Request, res: Response) {
    const q = String(req.query.q || req.query.query || req.body?.q || req.body?.query || '').trim();
    if (!q) return fail(res, 400, 'Parameter q (kata kunci) wajib diisi');

    const count = Math.min(Math.max(parseInt(String(req.query.count || req.body?.count || 10), 10) || 10, 1), 30);
    const region = String(req.query.region || req.body?.region || 'ID').toUpperCase();

    let data: Awaited<ReturnType<typeof searchGetdl>> | null = null;
    const errors: string[] = [];
    for (const fn of [searchGetdl, searchTikwm, searchNexray]) {
        try {
            const d = await fn(q, count, region);
            if (d.videos.length) { data = d; break; }
            errors.push(`${d.source}: hasil kosong`);
        } catch (e: any) {
            errors.push(e?.message || String(e));
        }
    }
    if (!data) return fail(res, 502, `Gagal mencari video TikTok: ${errors.join(' | ')}`);

    const base = req.baseUrl || 'https://ayakasync-am.my.id/api/v1';
    const key = req.apiKey;

    const results = data.videos.slice(0, count).map((v, i) => {
        const url = v.id ? `https://www.tiktok.com/@${v.author || 'tiktok'}/video/${v.id}` : null;
        return {
            index: i + 1,
            id: v.id,
            title: v.title,
            author: v.author,
            url,
            duration: `${v.duration}s`,
            play_url: v.play_url,
            cover_url: v.cover_url,
            created_at: v.created_at ? new Date(v.created_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : null,
            download_url: url ? `${base}/download/tiktok?url=${encodeURIComponent(url)}${key ? `&apikey=${encodeURIComponent(key)}` : ''}` : null,
        };
    });

    res.json({
        status: true,
        message: 'Berhasil mencari video TikTok',
        result: {
            query: q,
            region,
            total_results: data.total,
            has_more: data.has_more,
            data: results,
        },
    });
}
