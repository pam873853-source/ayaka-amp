/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * AM Search — cari video preset Alight Motion (TikTok) berdasarkan kata kunci
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * RestApis: ayakasync.biz.id
 * Note: Semua request lewat server Ayaka (API key amk_ milik user).
 *       Sumber dibatasi 5 request/menit per key → hasil di-cache 15 menit per kata kunci.
 *       Atur env IZZXD_APIKEY bila key sumber diganti.
 *       Request wajib HTTP/2 (HTTP/1.1 dari server diblokir Cloudflare sumber).
 */
import http2 from 'node:http2';
import { Request, Response } from '../_types';
import { CREATOR, CHANNEL, proxy } from '../_ayaka';

const SRC = 'https://api.izzxd.my.id/api/am/search';
const SRC_KEY = () => String(process.env.IZZXD_APIKEY || 'izzxd-pmbdom2').trim();
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36';
const TTL = 15 * 60e3;
const cache = new Map<string, { t: number; v: any }>();

const out = (res: Response, code: number, t0: number, body: Record<string, any>) =>
    res.status(code).json({ Creator: CREATOR, Saluran: CHANNEL, time: `${Date.now() - t0}ms`, ...body });

// GET via HTTP/2 (fetch bawaan Node hanya HTTP/1.1 → kena tantangan Cloudflare)
function h2get(url: string, ms = 30000): Promise<{ status: number; text: string }> {
    return new Promise((resolve, reject) => {
        const u = new URL(url);
        const client = http2.connect(u.origin);
        const done = (fn: () => void) => { clearTimeout(timer); try { client.close(); } catch {} fn(); };
        const timer = setTimeout(() => { try { client.destroy(); } catch {} reject(Object.assign(new Error('Server pencarian timeout'), { status: 504 })); }, ms);
        client.on('error', (e) => done(() => reject(e)));
        const req = client.request({ ':method': 'GET', ':path': u.pathname + u.search, 'user-agent': UA, accept: 'application/json, */*', 'accept-language': 'id-ID,id;q=0.9,en;q=0.8' });
        let status = 0; const chunks: Buffer[] = [];
        req.on('response', (h) => { status = Number(h[':status']) || 0; });
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', () => done(() => resolve({ status, text: Buffer.concat(chunks).toString('utf8') })));
        req.on('error', (e) => done(() => reject(e)));
        req.end();
    });
}

async function fetchSource(query: string) {
    const qs = new URLSearchParams({ query, apikey: SRC_KEY() });
    let last = '';
    for (let i = 0; i < 2; i++) {
        // coba fetch biasa (HTTP/1.1) dulu, lalu HTTP/2 -> sumber kadang menolak salah satunya
        let h: { status: number; text: string };
        try {
            const f = await fetch(`${SRC}?${qs}`, { headers: { 'User-Agent': UA, Accept: 'application/json, */*' }, signal: AbortSignal.timeout(30000) });
            h = { status: f.status, text: await f.text() };
            if (h.status >= 500 || /Just a moment/i.test(h.text)) h = await h2get(`${SRC}?${qs}`);
        } catch (e) { h = await h2get(`${SRC}?${qs}`); }
        const r = { status: h.status, ok: h.status >= 200 && h.status < 300 };
        const text = h.text;
        let j: any = null;
        try { j = JSON.parse(text); } catch { j = null; }
        if (r.ok && j?.status && j.result) return j.result;
        if (r.status === 429) throw Object.assign(new Error('Server pencarian sedang sibuk (batas 5 request/menit), coba lagi sebentar'), { status: 429 });
        last = j?.error || j?.message || (/Just a moment/i.test(text) ? 'diblokir Cloudflare' : `HTTP ${r.status}`);
        if (r.status < 500 && j) break;
        await new Promise((ok) => setTimeout(ok, 800));
    }
    throw Object.assign(new Error(`Gagal mencari preset: ${last}`), { status: 502 });
}

const toNum = (v: any) => (v === undefined || v === null || v === '' ? null : Number(v) || 0);

export default async function amSearch(req: Request, res: Response) {
    const t0 = Date.now();
    const query = String(req.query?.query ?? req.query?.q ?? req.body?.query ?? req.body?.q ?? '').trim();
    if (!query) return out(res, 400, t0, { status: false, message: "Parameter 'query' wajib diisi, contoh: ?query=Preset JJ kece" });
    if (query.length > 100) return out(res, 400, t0, { status: false, message: 'Kata kunci maksimal 100 karakter' });
    const key = query.toLowerCase().replace(/\s+/g, ' ');
    let data = cache.get(key);
    if (!data || Date.now() - data.t > TTL) {
        try {
            data = { t: Date.now(), v: await fetchSource(query) };
            cache.set(key, data);
            if (cache.size > 300) cache.delete(cache.keys().next().value as string);
        } catch (e: any) {
            if (data) { /* sumber gagal → pakai cache lama */ }
            else return out(res, Number(e?.status) || 502, t0, { status: false, message: e?.message || 'Gagal mencari preset' });
        }
    }

    const r = data.v || {};
    const items = (Array.isArray(r.items) ? r.items : []).map((v: any) => ({
        id: v.id ? String(v.id) : null,
        platform: v.platform || 'tiktok',
        url: v.url || null,
        title: v.title || '',
        author: v.author || null,
        thumb: v.thumb || null,
        duration: v.duration || null,
        views: toNum(v.views),
        music: v.music ? {
            title: v.music.title || null,
            author: v.music.author || null,
            cover: v.music.cover || null,
            url: v.music.url || null,
            // audio diunduh lewat server Ayaka (API key pemanggil)
            dl: v.music.url ? proxy(req, v.music.url, 'https://www.tiktok.com/', `${v.music.title || 'audio'}.mp3`) : null,
        } : null,
    }));

    return out(res, 200, t0, {
        status: true,
        result: {
            query: r.query || query,
            platform: r.platform || 'tiktok',
            total: items.length,
            cursor: r.cursor != null ? String(r.cursor) : null,
            hasMore: !!r.hasMore,
            items,
        },
    });
}
