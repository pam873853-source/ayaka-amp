/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * Nano Banana AI Image Editor (edit gambar pakai prompt teks)
 * Sumber scraper: github.com/xvnsync/scraper (ai/nanobanana.js) — XvnSynC t.me/luyatiem
 * Base: https://unwatermark.ai/nano-banana-editor/
 * Catatan:
 * - Kuota gratis unwatermark dihitung per IP, jadi create-job dikirim lewat proxy yang dirotasi otomatis.
 * - Polling hasil (get-job) tidak memakai kuota, jadi langsung tanpa proxy (lebih cepat & hemat proxy).
 * - Batas Vercel 60 detik: kalau gambar belum selesai, respon berisi job_id -> cek lagi pakai ?job=<job_id>
 */
import { randomUUID } from 'crypto';
import { ProxyAgent, fetch as uFetch } from 'undici';
import { ok, fail, q, wrap, bad, proxy, UA, Handler } from '../_ayaka';
import { Request, Response } from '../_types';

const BASE_URL = 'https://api.unwatermark.ai/api/web/v1/photo-editor-nano-banana';
const PRODUCT_CODE = '067003';
const PROXY_LIST_URL = 'https://api.ikyyxd.my.id/v2l/proxy-free/ikyy-xsample';
const SOURCE = 'https://unwatermark.ai/nano-banana-editor/';
const MAX_BYTES = 10 * 1024 * 1024;
const BUDGET_MS = 52000;          // sisa waktu aman dari maxDuration 60 detik
const CREATE_TIMEOUT = 15000;
const POLL_INTERVAL = 3000;
const MAX_PROXY_TRY = 8;
const PROBE_BATCH = 50;
const PROBE_TIMEOUT = 7000;
const RATIOS = ['match_input_image', '1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'];

const apiHeaders = () => ({ 'Product-Code': PRODUCT_CODE, 'Product-Serial': randomUUID(), 'User-Agent': UA });
const msgOf = (j: any) => (!j?.message ? '' : typeof j.message === 'string' ? j.message : j.message.id || j.message.en || '');
const upstream = (m: string) => { const e: any = new Error(m); e.response = { status: 502 }; return e; };
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const shuffle = <T>(a: T[]) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// ---------- proxy pool (di-cache selama instance hangat) ----------
type Px = { host: string; port: number; user: string; pass: string; key: string };
let pool: { t: number; list: Px[] } | null = null;
const badProxy = new Map<string, number>();

async function getProxies(): Promise<Px[]> {
    if (pool && Date.now() - pool.t < 10 * 60e3 && pool.list.length) return pool.list;
    const r = await fetch(PROXY_LIST_URL, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw upstream(`Gagal mengambil daftar proxy (HTTP ${r.status})`);
    const data: any = await r.json().catch(() => null);
    const seen = new Map<string, Px>();
    for (const raw of Array.isArray(data) ? data : []) {
        const m = String(raw || '').trim().match(/^([^:/\s]+):(\d{1,5}):([^:\s]+):(.+)$/);
        if (!m) continue;
        const p = { host: m[1], port: Number(m[2]), user: m[3], pass: m[4], key: `${m[1]}:${m[2]}:${m[3]}` };
        if (p.port > 0 && p.port < 65536) seen.set(p.key, p);
    }
    if (!seen.size) throw upstream('Daftar proxy kosong / format tidak sesuai');
    pool = { t: Date.now(), list: [...seen.values()] };
    return pool.list;
}

const agentOf = (p: Px) => new ProxyAgent({ uri: `http://${p.host}:${p.port}`, token: `Basic ${Buffer.from(`${p.user}:${p.pass}`).toString('base64')}` });
const goodProxy = new Set<string>();   // proxy yang terakhir terbukti hidup (dicoba duluan)

// Cek banyak proxy sekaligus (HEAD ke api.unwatermark.ai), ambil yang paling cepat hidup.
// Banyak kredensial di daftar proxy gratis sudah mati (407), jadi probe paralel jauh lebih cepat.
async function probeProxies(list: Px[], want: number, timeout = PROBE_TIMEOUT): Promise<Px[]> {
    const now = Date.now();
    const pending = shuffle(list.filter(p => (badProxy.get(p.key) || 0) < now));
    pending.sort((a, b) => Number(goodProxy.has(b.key)) - Number(goodProxy.has(a.key)));
    const found: Px[] = [];
    for (let i = 0; i < pending.length && found.length < want; i += PROBE_BATCH) {
        const batch = pending.slice(i, i + PROBE_BATCH);
        await new Promise<void>(resolve => {
            let left = batch.length;
            const done = () => { if (--left === 0 || found.length >= want) resolve(); };
            for (const p of batch) {
                const agent = agentOf(p);
                uFetch('https://api.unwatermark.ai/', { method: 'HEAD', headers: { 'User-Agent': UA }, dispatcher: agent, signal: AbortSignal.timeout(timeout), redirect: 'manual' })
                    .then(r => {
                        if (r.status === 407 || r.status === 429 || r.status >= 500) throw new Error('HTTP ' + r.status);
                        found.push(p); goodProxy.add(p.key);
                    })
                    .catch(() => { badProxy.set(p.key, Date.now() + 30 * 60e3); goodProxy.delete(p.key); })
                    .finally(() => { agent.destroy().catch(() => {}); done(); });
            }
        });
    }
    // satu kredensial per IP di depan (kuota unwatermark dihitung per IP)
    const first: Px[] = [], rest: Px[] = [], ips = new Set<string>();
    for (const p of found) { const ip = `${p.host}:${p.port}`; (ips.has(ip) ? rest : first).push(p); ips.add(ip); }
    return [...first, ...rest];
}

// ---------- input gambar ----------
function publicUrl(raw: string) {
    let u: URL;
    try { u = new URL(raw); } catch { throw bad('URL gambar tidak valid'); }
    if (!/^https?:$/.test(u.protocol)) throw bad('URL gambar harus memakai http atau https');
    const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || h === '0.0.0.0' || h === '::1'
        || /^(127|10)\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)
        || /^f[cd][0-9a-f]{2}:/i.test(h) || /^fe80:/i.test(h)) throw bad('Host url tidak diizinkan');
    return u;
}

function mimeOf(b: Buffer) {
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['image/jpeg', 'jpg'];
    if (b[0] === 0x89 && b.subarray(1, 4).toString('ascii') === 'PNG') return ['image/png', 'png'];
    if (b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP') return ['image/webp', 'webp'];
    if (b.subarray(0, 4).toString('ascii') === 'GIF8') return ['image/gif', 'gif'];
    if (b.subarray(4, 12).toString('ascii') === 'ftypavif') return ['image/avif', 'avif'];
    if (b[0] === 0x42 && b[1] === 0x4d) return ['image/bmp', 'bmp'];
    return null;
}

async function getImage(req: Request): Promise<{ buffer: Buffer; mime: string; name: string; mode: string }> {
    const b64 = q(req, 'file', 'base64');
    let buffer: Buffer, mode: string;
    if (b64 && !/^https?:\/\//i.test(b64)) {
        const m = b64.match(/^data:[^,]*;base64,(.*)$/s);
        buffer = Buffer.from((m ? m[1] : b64).replace(/\s+/g, ''), 'base64');
        mode = 'file';
    } else {
        const raw = q(req, 'url', 'image', 'img') || b64;
        if (!raw) throw bad("Parameter 'url' (link gambar) atau 'file' (base64 via POST JSON) wajib diisi");
        const u = publicUrl(raw);
        const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'image/*,*/*;q=0.5' }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
        if (!r.ok) throw bad(`Gagal mengunduh gambar (HTTP ${r.status})`);
        if (Number(r.headers.get('content-length') || 0) > MAX_BYTES) throw bad('Gambar maksimal 10 MB');
        buffer = Buffer.from(await r.arrayBuffer());
        mode = 'url';
    }
    if (!buffer.length) throw bad('File gambar kosong');
    if (buffer.length > MAX_BYTES) throw bad('Gambar maksimal 10 MB');
    const mt = mimeOf(buffer);
    if (!mt) throw bad('File bukan gambar yang didukung (jpg, png, webp, gif, avif, bmp)');
    return { buffer, mime: mt[0], name: `image.${mt[1]}`, mode };
}

// ---------- create job (lewat proxy rotasi) ----------
async function createJob(img: { buffer: Buffer; mime: string; name: string }, prompt: string, ratio: string, deadline: number) {
    const form = new FormData();
    form.append('target_images', new Blob([img.buffer], { type: img.mime }), img.name);
    form.append('prompt', prompt);
    form.append('ratio', ratio);
    const tmp = new globalThis.Response(form);
    const ctype = tmp.headers.get('content-type') || '';
    const body = Buffer.from(await tmp.arrayBuffer());

    const all = await getProxies();
    let last = '';
    let tried = 0;
    const used = new Set<string>();
    for (let round = 0; round < 2 && tried < MAX_PROXY_TRY && Date.now() < deadline - 10000; round++) {
        const live = (await probeProxies(all.filter(p => !used.has(p.key)), 4)).filter(p => !used.has(p.key));
        if (!live.length) { last = last || 'tidak ada proxy yang hidup'; break; }
        for (const p of live) {
            if (tried >= MAX_PROXY_TRY || Date.now() > deadline - 10000) break;
            tried++; used.add(p.key);
            const agent = agentOf(p);
            try {
                const r = await uFetch(`${BASE_URL}/create-job`, {
                    method: 'POST', headers: { ...apiHeaders(), 'Content-Type': ctype }, body, dispatcher: agent,
                    signal: AbortSignal.timeout(Math.min(CREATE_TIMEOUT, deadline - Date.now()))
                });
                const j: any = await r.json().catch(() => null);
                if (j?.result?.job_id) return { jobId: String(j.result.job_id), tried };
                last = msgOf(j) || `HTTP ${r.status}`;
                // error dari isi permintaan (prompt/gambar), bukan limit IP -> tidak perlu ganti proxy
                if (j && j.code && j.code !== 300017 && r.status < 500 && !/limit|quota|usage|frequent|busy|penggunaan/i.test(last)) throw bad(last);
                // kuota IP ini habis -> semua kredensial di IP yang sama ditandai 1 jam
                for (const x of all) if (x.host === p.host && x.port === p.port) { badProxy.set(x.key, Date.now() + 60 * 60e3); used.add(x.key); }
            } catch (e: any) {
                if (e?.code === 400) throw e;
                last = e?.cause?.message || e?.message || String(e);
                badProxy.set(p.key, Date.now() + 10 * 60e3);
            } finally {
                agent.destroy().catch(() => {});
            }
        }
    }
    throw upstream(`Semua proxy gagal membuat job (${tried} percobaan): ${last || 'tidak ada proxy aktif'}`);
}

// ---------- get job (tanpa proxy) ----------
async function getJob(jobId: string) {
    const r = await fetch(`${BASE_URL}/get-job/${encodeURIComponent(jobId)}`, { headers: apiHeaders(), signal: AbortSignal.timeout(12000) });
    const j: any = await r.json().catch(() => null);
    if (!j) throw upstream(`Respon get-job tidak valid (HTTP ${r.status})`);
    if (j.result?.status === 1) return { done: true as const, data: j.result };
    const m = msgOf(j);
    const failed = /fail|error|invalid|denied|reject|nsfw|limit|quota|not\s*found|expired|cancel|gagal|tidak/i.test(m)
        && !(j.code === 100000 || j.code === 300000 || j.result?.status === 0);
    if (failed) throw upstream('Nano Banana gagal memproses gambar: ' + m);
    return { done: false as const, message: m };
}

function formatDone(req: Request, jobId: string, d: any, extra: Record<string, any> = {}) {
    const outs: string[] = (Array.isArray(d.output_url) ? d.output_url : [d.output_url]).filter(Boolean);
    return {
        job_id: jobId,
        status: 'completed',
        ...extra,
        image: outs[0] ? proxy(req, outs[0], SOURCE, `nanobanana-${jobId}.png`) : null,
        images: outs.map((u, i) => proxy(req, u, SOURCE, `nanobanana-${jobId}_${i}.png`)),
        input_image: d.input_url ? proxy(req, d.input_url, SOURCE) : null,
        source: SOURCE,
        timestamp: new Date().toISOString()
    };
}

async function waitJob(req: Request, res: Response, jobId: string, deadline: number, extra: Record<string, any>) {
    while (Date.now() < deadline) {
        const r = await getJob(jobId);
        if (r.done) return ok(res, formatDone(req, jobId, r.data, extra), 'Gambar berhasil diedit dengan Nano Banana');
        if (Date.now() + POLL_INTERVAL > deadline) break;
        await sleep(POLL_INTERVAL);
    }
    return res.status(202).json({
        status: true,
        message: 'Gambar masih diproses. Cek lagi beberapa detik lagi memakai parameter job.',
        result: { job_id: jobId, status: 'processing', ...extra, check: `${req.baseUrl || 'https://ayakasync.biz.id/api/v1'}/ai/nanobanana?job=${jobId}` }
    });
}

// GET  /api/v1/ai/nanobanana?url=<link gambar>&prompt=<instruksi>&ratio=<opsional>
// POST /api/v1/ai/nanobanana  JSON { file: <base64>, prompt, ratio }
// GET  /api/v1/ai/nanobanana?job=<job_id>   (cek hasil job yang belum selesai)
const nanobanana: Handler = wrap(async (req, res) => {
    const t0 = Date.now();
    const deadline = t0 + BUDGET_MS;

    const job = q(req, 'job', 'job_id');
    if (job) {
        if (!/^[a-f0-9-]{16,64}$/i.test(job)) return fail(res, 400, 'job_id tidak valid');
        return waitJob(req, res, job, Math.min(deadline, t0 + 40000), {});
    }

    const prompt = q(req, 'prompt', 'text', 'q');
    if (!prompt) return fail(res, 400, "Parameter 'prompt' wajib diisi. Contoh: ubah jadi gaya anime");
    if (prompt.length > 2000) return fail(res, 400, 'Prompt terlalu panjang (maks 2000 karakter)');
    const ratio = q(req, 'ratio') || 'match_input_image';
    if (!RATIOS.includes(ratio)) return fail(res, 400, `Ratio tidak tersedia. Pilihan: ${RATIOS.join(', ')}`);

    const img = await getImage(req);
    const { jobId, tried } = await createJob(img, prompt, ratio, deadline);
    return waitJob(req, res, jobId, deadline, { prompt, ratio, input_mode: img.mode, proxy_attempt: tried });
});

export default nanobanana;
