/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * preset am search
 * Creator: AyakaSync
 * Base: https://amfinder.web.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: req scrape bawa url
 */
import crypto from 'node:crypto';
import { Request, Response } from '../_types';

const BASE = 'https://amfinder.web.id';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const BROWSER = {
    'User-Agent': UA,
    'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
    'sec-ch-ua': '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': '"Windows"',
    'Sec-Fetch-Site': 'same-origin',
    'Sec-Fetch-Mode': 'cors',
    'Sec-Fetch-Dest': 'empty',
    'Referer': BASE + '/'
};

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

class Jar {
    c: Record<string, string> = {};
    take(h: Headers) {
        const list: string[] = (h as any).getSetCookie ? (h as any).getSetCookie() : [];
        for (const s of list) {
            const kv = s.split(';')[0];
            const i = kv.indexOf('=');
            if (i > 0) this.c[kv.slice(0, i).trim()] = kv.slice(i + 1).trim();
        }
    }
    get header() { return Object.entries(this.c).map(([k, v]) => k + '=' + v).join('; '); }
}

async function handshake(jar: Jar, body: any) {
    const res = await fetch(BASE + '/api/v/9c72e41f', {
        method: 'POST',
        headers: { ...BROWSER, 'Content-Type': 'application/json', 'Accept': '*/*', 'Origin': BASE, ...(jar.header ? { Cookie: jar.header } : {}) },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20000)
    });
    jar.take(res.headers);
    const j: any = await res.json().catch(() => ({}));
    if (!res.ok || j.ok === false) throw new Error('Handshake ditolak: ' + (j.error || 'HTTP ' + res.status));
    return j;
}

// Ulang proses token keamanan amfinder (sama seperti di browser)
async function getToken(jar: Jar) {
    const did = crypto.randomUUID();
    const t0 = Date.now();
    const o = await handshake(jar, { did });

    // canvas fingerprint (angka hash, dibuat stabil per salt)
    let c = 0;
    const seed = 'AM:' + String(o.salt).slice(0, 8) + ':' + String(o.p).slice(0, 4);
    for (let i = 0; i < seed.length; i++) c = (c << 5) - c + seed.charCodeAt(i) * 131 | 0;
    const env = { c: c || 1, sw: 1920, sh: 1080, cd: 24, dpr: 1, tz: 'Asia/Jakarta', tzo: -420, hc: 8, mtp: 0, w: true, d: true };

    // algoritma browser v3 (amfinder.web.id, Des 2026)
    let n = 32315;
    const s = `${o.salt}:${o.p}:${env.tz}:${env.tzo}:${env.cd}:${env.mtp}:${env.dpr}`;
    for (let e = 0; e < s.length; e++) { n = (n << 5) - n + s.charCodeAt(e) * (e + 1) | 0; n ^= n >>> 7; }
    const bstr = `v3#${o.p}#${o.cid}#${o.salt}#${env.c}#${env.sw}x${env.sh}#${env.tz}#${env.tzo}#${env.hc}#${env.dpr}#${env.mtp}#${n}`;
    const bsig = crypto.createHash('sha256').update(bstr).digest('hex');

    const msg = `${o.p}#${o.cid}#${did}#${o.ts}#${bsig}#${String(o.salt).slice(0, 8)}`;
    const k2 = crypto.createHmac('sha256', Buffer.from(o.salt, 'hex')).update(`${o.p}:am-pow-v3`).digest();
    let u: Buffer = Buffer.from(msg);
    const rounds = Math.max(1, Math.min(1e5, Math.floor(o.rounds || 1)));
    for (let i = 0; i < rounds; i++) u = crypto.createHmac('sha256', k2).update(u).digest();

    // browser butuh waktu untuk proof-of-work, jangan terlalu cepat
    const wait = 1200 - (Date.now() - t0);
    if (wait > 0) await sleep(wait);

    const r = await handshake(jar, { cid: o.cid, did, ts: o.ts, proof: u.toString('hex'), bsig, env, score: 0, reasons: [] });
    if (!r.token) throw new Error('Token keamanan tidak didapat');
    return r.token as string;
}

async function findPresets(url: string) {
    const jar = new Jar();
    const token = await getToken(jar);
    const res = await fetch(`${BASE}/api/find?url=${encodeURIComponent(url)}&t=${encodeURIComponent(token)}`, {
        headers: { ...BROWSER, 'Accept': 'text/event-stream', 'Cache-Control': 'no-cache', ...(jar.header ? { Cookie: jar.header } : {}) },
        signal: AbortSignal.timeout(50000)
    });
    if (!res.ok || !res.body) {
        const t = await res.text().catch(() => '');
        let m = 'HTTP ' + res.status;
        try { m = JSON.parse(t).error || m; } catch {}
        throw new Error('amfinder: ' + m);
    }

    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '', ev = '';
    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buf += dec.decode(value, { stream: true });
            const lines = buf.split('\n');
            buf = lines.pop() || '';
            for (const line of lines) {
                if (line.startsWith('event: ')) { ev = line.slice(7).trim(); continue; }
                if (!line.startsWith('data: ')) continue;
                const raw = line.slice(6).trim();
                if (ev === 'error') {
                    let m = raw;
                    try { const j = JSON.parse(raw); m = j.message || j.error || raw; } catch {}
                    throw new Error(m || 'Gagal mencari preset');
                }
                if (ev !== 'result') continue;
                try { return { data: JSON.parse(raw), jar }; } catch { throw new Error('Parse error: ' + raw.slice(0, 120)); }
            }
        }
    } finally {
        reader.cancel().catch(() => {});
    }
    throw new Error('Stream selesai tanpa hasil');
}

async function uploadUguu(buffer: Buffer, filename: string) {
    const form = new FormData();
    form.append('files[]', new Blob([buffer], { type: 'video/mp4' }), filename);
    const res = await fetch('https://uguu.se/upload.php', { method: 'POST', headers: { 'User-Agent': UA }, body: form, signal: AbortSignal.timeout(15000) });
    const j: any = await res.json().catch(() => ({}));
    const url = j?.files?.[0]?.url;
    if (!url) throw new Error('Uguu gagal: ' + (j.description || 'HTTP ' + res.status));
    return url as string;
}

const isVideoHost = (u: string) => /^https:\/\/([a-z0-9-]+\.)*(tiktokcdn(-[a-z]+)?\.com|tiktokv\.com|tiktok\.com|amfinder\.web\.id)\//i.test(u);

function videoProxyUrl(req: Request, src: string) {
    const p = new URLSearchParams({ src });
    if (req.apiKey) p.set('apikey', req.apiKey);
    return `${req.baseUrl || 'https://ayakasync.biz.id/api/v1'}/amfinder/preset/video?${p.toString()}`;
}

// GET /api/v1/amfinder/preset/video?src=<link video dari hasil preset>
export async function amfinderVideo(req: Request, res: Response) {
    const src = String(req.query.src || '').trim();
    if (!src || !isVideoHost(src)) return res.status(400).json({ status: false, message: "Parameter 'src' harus link video dari hasil AM Preset Finder." });
    if (!res.stream) return res.status(500).json({ status: false, message: 'Streaming tidak didukung server' });
    try {
        const range = String(req.headers?.range || '');
        const fromAmf = src.startsWith(BASE);
        const media = await fetch(src, {
            headers: { ...(fromAmf ? { ...BROWSER, Accept: '*/*' } : { 'User-Agent': UA, Referer: 'https://www.tiktok.com/' }), ...(range ? { Range: range } : {}) },
            signal: AbortSignal.timeout(50000)
        });
        const ct = String(media.headers.get('content-type') || '');
        if (!media.ok || ct.includes('json') || ct.includes('html')) {
            return res.status(502).json({ status: false, message: `Video HTTP ${media.status} (link mungkin sudah kedaluwarsa, cari ulang presetnya)` });
        }
        const id = (/\/video\/(\d+)/.exec(src) || [])[1] || String(Date.now());
        const h: Record<string, string> = {
            'Content-Type': ct || 'video/mp4',
            'Content-Disposition': `attachment; filename="amfinder-${id}.mp4"`,
            'Accept-Ranges': 'bytes'
        };
        for (const k of ['content-length', 'content-range']) { const v = media.headers.get(k); if (v) h[k] = v; }
        return await res.stream(media.body as any, media.status, h);
    } catch (e: any) {
        return res.status(500).json({ status: false, message: e?.message || 'Gagal streaming video' });
    }
}

// GET /api/v1/amfinder/preset?url=<tiktok / youtube url>
export default async function amfinderHandler(req: Request, res: Response) {
    const input = String(req.query.url || req.body?.url || '').trim();
    if (!input) return res.status(400).json({ status: false, message: "Parameter 'url' diperlukan." });
    if (!/^https?:\/\/([a-z0-9-]+\.)*(tiktok\.com|youtube\.com|youtu\.be)\//i.test(input)) {
        return res.status(400).json({ status: false, message: 'URL harus link video TikTok atau YouTube' });
    }

    try {
        const { data, jar }: any = await findPresets(input);
        if (data?.ok === false) return res.status(502).json({ status: false, message: data.error || 'Gagal mencari preset' });

        // video tanpa watermark -> upload ke Uguu biar link-nya awet
        let video: string | null = null;
        const vid = String(data?.video?.id || data?.videoId || (/\/video\/(\d+)/.exec(String(data?.videoUrl || input)) || [])[1] || '');
        const raw = data?.video?.playUrlNoWm || '';
        const candidates: string[] = [];
        // proxy video amfinder paling stabil (link CDN TikTok sering terkunci IP)
        if (vid) candidates.push(BASE + '/api/video/' + vid);
        if (raw) {
            const abs = /^https?:\/\//i.test(raw) ? raw : BASE + (raw.startsWith('/') ? '' : '/') + raw;
            if (!candidates.includes(abs)) candidates.push(abs);
        }
        for (const src of candidates) {
            try {
                const fromAmf = src.startsWith(BASE);
                const r = await fetch(src, {
                    headers: fromAmf ? { ...BROWSER, Accept: '*/*', ...(jar?.header ? { Cookie: jar.header } : {}) } : { 'User-Agent': UA, Referer: 'https://www.tiktok.com/' },
                    signal: AbortSignal.timeout(20000)
                });
                const ct = String(r.headers.get('content-type') || '');
                if (!r.ok || ct.includes('json') || ct.includes('html')) throw new Error('HTTP ' + r.status);
                const buf = Buffer.from(await r.arrayBuffer());
                if (buf.length < 10000) throw new Error('video kosong');
                video = await uploadUguu(buf, `tiktok_${vid || Date.now()}.mp4`);
                break;
            } catch {}
        }
        // Uguu gagal / down -> pakai link video lewat server Ayaka sendiri
        const direct = candidates[0] || null;
        if (!video && direct) video = videoProxyUrl(req, direct);

        return res.json({
            status: true,
            result: {
                video,
                video_direct: direct,
                presets: data.presetLinks ?? [],
                ok: data.ok,
                found: data.found,
                author: data.author,
                videoUrl: data.videoUrl,
                description: data.video?.description?.trim(),
                stats: data.video?.stats,
                cover: data.video?.cover,
                authorDetail: data.authorDetail
            }
        });
    } catch (e: any) {
        const msg = e?.name === 'TimeoutError' ? 'Timeout dari upstream' : (e?.message || 'Gagal mencari preset');
        return res.status(502).json({ status: false, message: msg });
    }
}
