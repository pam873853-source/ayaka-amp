/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Handler umum untuk endpoint hasil pindahan scrapr (github.com/coflyn/scrapr, MIT)
 * - Coba provider satu per satu (urutan = hasil uji coba), berhenti di provider pertama yang sukses
 * - Param opsional "method" untuk memaksa satu provider
 * - Semua link media di hasil diubah ke server Ayaka sendiri: <baseUrl>/download/proxy?t=...&apikey=...
 */
import crypto from 'crypto';
import { Request, Response } from '../_types';

export const CREATOR = 'AyakaSync';
export const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const DEFAULT_BASE = 'https://ayakasync-am.my.id/api/v1';

export type Scraper = (url: string) => Promise<any>;
export type ProviderMap = Record<string, any>;

const PER_PROVIDER_MS = 25000;
const TOTAL_MS = 52000;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36';

// Field yang bukan link media (dibiarkan apa adanya)
const KEEP_KEYS = new Set(['originalUrl', 'destinationUrl', 'hops', 'source', 'sourceUrl', 'pageUrl']);

const ok = (res: Response, message: string, result: any) =>
    res.json({ status: true, creator: CREATOR, channel: CHANNEL, message, result });
const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });

// ---------- token proxy (ditandatangani HMAC supaya tidak bisa dipakai untuk URL sembarang) ----------
const SECRET = process.env.PROXY_SECRET || process.env.NEON_DATABASE_URL || 'ayakasync-media-proxy';
const b64u = (s: string) => Buffer.from(s).toString('base64url');
const sign = (data: string) => crypto.createHmac('sha256', SECRET).update(data).digest('base64url').slice(0, 22);

export function makeToken(u: string, referer?: string, name?: string) {
    const data = b64u(JSON.stringify({ u, r: referer || undefined, n: name || undefined }));
    return `${data}.${sign(data)}`;
}
export function readToken(t: string): { u: string; r?: string; n?: string } | null {
    const [data, sig] = String(t || '').split('.');
    if (!data || !sig) return null;
    const exp = sign(data);
    if (sig.length !== exp.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(exp))) return null;
    try { const o = JSON.parse(Buffer.from(data, 'base64url').toString()); return o && typeof o.u === 'string' ? o : null; } catch { return null; }
}

export function proxyUrl(req: Request, u: string, referer?: string, name?: string) {
    const base = req.baseUrl || DEFAULT_BASE;
    const key = req.apiKey;
    return `${base}/download/proxy?t=${makeToken(u, referer, name)}${key ? `&apikey=${encodeURIComponent(key)}` : ''}`;
}

function rewrite(v: any, req: Request, referer: string, key = ''): any {
    if (Array.isArray(v)) return v.map((x) => rewrite(x, req, referer, key));
    if (v && typeof v === 'object') {
        const o: any = {};
        for (const [k, x] of Object.entries(v)) o[k] = KEEP_KEYS.has(k) ? x : rewrite(x, req, referer, k);
        return o;
    }
    if (typeof v === 'string' && /^https?:\\?\/\\?\//i.test(v)) {
        const clean = v.replace(/\\\//g, '/'); // beberapa provider mengembalikan "https:\/\/..."
        return KEEP_KEYS.has(key) ? clean : proxyUrl(req, clean, referer);
    }
    return v;
}

const fnOf = (m: any): Scraper | null => {
    if (typeof m === 'function') return m;
    if (m && typeof m.scrape === 'function') return m.scrape;
    if (m && typeof m.default === 'function') return m.default;
    if (m && m.default && typeof m.default.scrape === 'function') return m.default.scrape;
    return null;
};

function withTimeout<T>(p: Promise<T>, ms: number, name: string): Promise<T> {
    let t: any;
    return Promise.race([
        p.finally(() => clearTimeout(t)),
        new Promise<T>((_, rej) => { t = setTimeout(() => rej(new Error(`${name}: timeout ${Math.round(ms / 1000)}s`)), ms); }),
    ]);
}

export function scraprRoute(opts: { name: string; providers: ProviderMap; hosts?: RegExp; param?: string }) {
    const order = Object.keys(opts.providers);
    const param = opts.param || 'url';
    return async function handler(req: Request, res: Response) {
        const url = String(req.query[param] || req.body?.[param] || '').trim();
        if (!url) return fail(res, 400, `Parameter '${param}' diperlukan.`);
        if (!/^https?:\/\//i.test(url)) return fail(res, 400, 'URL harus diawali http:// atau https://');
        if (opts.hosts && !opts.hosts.test(url)) return fail(res, 400, `URL bukan link ${opts.name} yang didukung.`);

        const want = String(req.query.method || req.body?.method || '').trim().toLowerCase();
        if (want && !order.includes(want)) return fail(res, 400, `method tidak dikenal. Pilihan: ${order.join(', ')}`);
        const list = want ? [want] : order;

        let referer = '';
        try { referer = new URL(url).origin + '/'; } catch { /* abaikan */ }

        const started = Date.now();
        const errors: string[] = [];
        for (const name of list) {
            const left = TOTAL_MS - (Date.now() - started);
            if (left < 3000) { errors.push(`${name}: dilewati (waktu habis)`); break; }
            const fn = fnOf(opts.providers[name]);
            if (!fn) { errors.push(`${name}: tidak tersedia`); continue; }
            try {
                const r: any = await withTimeout(Promise.resolve(fn(url)), Math.min(PER_PROVIDER_MS, left), name);
                if (r && r.status && r.result) {
                    return ok(res, `Berhasil (${opts.name} via ${name})`, {
                        creator: CREATOR,
                        channel: CHANNEL,
                        provider: name,
                        source_url: url,
                        ...rewrite(r.result, req, referer),
                    });
                }
                errors.push(`${name}: ${r?.message || 'gagal'}`);
            } catch (e: any) {
                errors.push(`${name}: ${e?.message || String(e)}`);
            }
        }
        return fail(res, 502, `Gagal mengambil data ${opts.name}. ${errors.join(' | ')}`);
    };
}

// ---------- /download/proxy : stream file lewat server Ayaka (halaman web -> redirect) ----------
const safeName = (s: string) => s.replace(/[^\w.\- ()\[\]]+/g, '_').slice(0, 120) || 'file';

export async function mediaProxy(req: Request, res: Response) {
    const tok = readToken(String(req.query.t || req.body?.t || ''));
    if (!tok) return fail(res, 400, "Parameter 't' tidak valid. Ambil link dari hasil endpoint Download / Resolver / Komik / Anime.");
    if (!/^https?:\/\//i.test(tok.u)) return fail(res, 400, 'URL tujuan tidak valid');
    if (!res.stream) return fail(res, 500, 'Streaming tidak didukung server');

    const range = String(req.headers?.range || '');
    // Beberapa CDN (nekos.best) memblokir UA desktop Chrome -> pakai UA khusus per host
    let host = ''; try { host = new URL(tok.u).hostname; } catch { /* abaikan */ }
    const ua = /(^|\.)nekos\.best$/i.test(host) ? 'AyakaSync/1.0 (+https://ayakasync-am.my.id)' : UA;
    const headers: Record<string, string> = { 'User-Agent': ua, Accept: '*/*' };
    if (tok.r) { headers.Referer = tok.r; }
    if (range) headers.Range = range;

    let up: globalThis.Response;
    try {
        up = await fetch(tok.u, { headers, redirect: 'follow', signal: AbortSignal.timeout(55000) });
    } catch (e: any) {
        return fail(res, 502, `Gagal menghubungi sumber: ${e?.message || e}`);
    }
    if (!up.ok && up.status !== 206) {
        // Sumber menolak di-stream dari server (butuh cookie / POST / IP user) -> redirect lewat server Ayaka
        try { await up.body?.cancel(); } catch { /* abaikan */ }
        return res.stream(null as any, 302, { Location: tok.u, 'X-Creator': CREATOR, 'X-Upstream-Status': String(up.status) });
    }

    const ct = up.headers.get('content-type') || 'application/octet-stream';
    // Playlist HLS (.m3u8): tulis ulang setiap segmen / sub-playlist supaya ikut lewat server Ayaka
    if (/mpegurl/i.test(ct) || /\.m3u8(\?|$)/i.test(up.url || tok.u)) {
        const text = await up.text();
        const baseU = up.url || tok.u;
        const fix = (u: string) => { try { return proxyUrl(req, new URL(u, baseU).toString(), tok.r); } catch { return u; } };
        const out = text.split(/\r?\n/).map((line) => {
            const l = line.trim();
            if (!l) return line;
            if (l.startsWith('#')) return line.replace(/URI="([^"]+)"/g, (_m, u) => `URI="${fix(u)}"`);
            return fix(l);
        }).join('\n');
        const body = new Blob([out]).stream();
        return res.stream(body as any, 200, { 'Content-Type': 'application/vnd.apple.mpegurl', 'X-Creator': CREATOR });
    }
    // Halaman web (player / halaman download) tidak bisa di-stream -> redirect lewat server Ayaka
    if (/text\/html/i.test(ct) && String(req.query.raw || '') !== '1') {
        try { await up.body?.cancel(); } catch { /* abaikan */ }
        return res.stream(null as any, 302, { Location: up.url || tok.u });
    }

    let name = tok.n || '';
    if (!name) { try { name = decodeURIComponent(new URL(up.url || tok.u).pathname.split('/').pop() || ''); } catch { /* abaikan */ } }
    const h: Record<string, string> = {
        'Content-Type': ct,
        'Content-Disposition': `inline; filename="${safeName(name || 'ayakasync-media')}"`,
        'Accept-Ranges': up.headers.get('accept-ranges') || 'bytes',
        'X-Creator': CREATOR,
    };
    for (const k of ['content-length', 'content-range', 'last-modified', 'etag']) { const v = up.headers.get(k); if (v) h[k] = v; }
    return res.stream(up.body as any, up.status, h);
}
