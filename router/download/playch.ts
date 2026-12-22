/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Play Channel (playch) — cari lagu YouTube, jadikan voice note (PTT) OGG Opus + waveform
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: Semua proses di server Ayaka (yt-search + ffmpeg). Hasil siap dikirim bot
 *       sebagai PTT ke channel / chat WhatsApp (audio + waveform).
 *       ffmpeg: FFMPEG_PATH / ffmpeg di PATH / diunduh otomatis ke /tmp (sekali per instance).
 */
import { Request, Response } from '../_types';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import yts from 'yt-search';

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const BASE = 'https://ayakasync-am.my.id/api/v1';
const UA = 'Mozilla/5.0';
const RELAY = (id: string) => `https://youtubeultra.com/api/download/jobs/v18-${id}/file?relay=1`;
const FFMPEG_URL = 'https://github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/ffmpeg-linux-x64.gz';
const MAX_SECONDS = 15 * 60;          // batas durasi lagu (Vercel 60 detik)
const MAX_SOURCE = 120 * 1024 * 1024; // batas file sumber
const TMP = path.join(os.tmpdir(), 'ayaka-playch');

type Handler = (req: Request, res: Response) => any;

const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });
const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) { return fail(res, Number(e?.status) || (e?.name === 'TimeoutError' ? 504 : 502), e?.message || 'Gagal memproses lagu'); }
};
const pick = (req: Request, ...keys: string[]) => {
    for (const k of keys) {
        const v = req.body?.[k] ?? req.query?.[k];
        if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
    }
    return '';
};
const safeDelete = (f?: string | null) => { try { if (f && fs.existsSync(f)) fs.unlinkSync(f); } catch {} };
const safeName = (s: string) => String(s || 'audio').replace(/[^a-zA-Z0-9 ._-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 100) || 'audio';
const fmtDur = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---------- ffmpeg ----------
let ffmpegPromise: Promise<string> | null = null;
function canRun(bin: string) {
    return new Promise<boolean>((ok) => {
        try {
            const p = spawn(bin, ['-version'], { stdio: 'ignore' });
            p.on('error', () => ok(false));
            p.on('close', (c) => ok(c === 0));
        } catch { ok(false); }
    });
}
async function getFfmpeg(): Promise<string> {
    if (ffmpegPromise) return ffmpegPromise;
    ffmpegPromise = (async () => {
        for (const p of [process.env.FFMPEG_PATH, 'ffmpeg', '/usr/bin/ffmpeg', '/usr/local/bin/ffmpeg'].filter(Boolean) as string[]) {
            if (await canRun(p)) return p;
        }
        const bin = path.join(os.tmpdir(), 'ayaka-ffmpeg');
        if (fs.existsSync(bin) && await canRun(bin)) return bin;
        const r = await fetch(FFMPEG_URL, { signal: AbortSignal.timeout(40000) });
        if (!r.ok || !r.body) throw err(503, `ffmpeg tidak tersedia di server (HTTP ${r.status})`);
        const part = `${bin}.${process.pid}.part`;
        await pipeline(Readable.fromWeb(r.body as any), zlib.createGunzip(), fs.createWriteStream(part, { mode: 0o755 }));
        fs.renameSync(part, bin);
        if (!(await canRun(bin))) throw err(503, 'ffmpeg gagal dijalankan di server');
        return bin;
    })();
    ffmpegPromise.catch(() => { ffmpegPromise = null; });
    return ffmpegPromise;
}
function ff(args: string[], collect = false): Promise<Buffer> {
    return new Promise(async (resolve, reject) => {
        const bin = await getFfmpeg().catch(reject);
        if (!bin) return;
        const p = spawn(bin, ['-hide_banner', '-loglevel', 'error', ...args]);
        const out: Buffer[] = []; let errLog = '';
        p.stdout.on('data', (d) => { if (collect) out.push(d); });
        p.stderr.on('data', (d) => { errLog += d.toString(); });
        p.on('error', reject);
        p.on('close', (code) => code === 0 ? resolve(Buffer.concat(out)) : reject(err(500, `ffmpeg gagal: ${errLog.slice(-300) || 'exit ' + code}`)));
    });
}

// ---------- YouTube ----------
const ID_RE = /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?|shorts|live)\/|.*[?&]v=)|youtu\.be\/|music\.youtube\.com\/watch\?v=)([A-Za-z0-9_-]{11})/i;

type Video = { id: string; title: string; author: string; seconds: number; thumbnail: string; url: string; views: number };
const toVideo = (v: any, id?: string): Video => {
    const vid = id || v.videoId;
    return { id: vid, title: v.title, author: v.author?.name || '', seconds: Number(v.seconds) || 0, thumbnail: v.thumbnail || v.image, url: `https://www.youtube.com/watch?v=${vid}`, views: Number(v.views) || 0 };
};

// Link / ID YouTube -> 1 video. Judul -> beberapa kandidat (cadangan bila video pertama gagal diproses)
async function findVideos(q: string): Promise<Video[]> {
    const m = q.match(ID_RE) || (/^[A-Za-z0-9_-]{11}$/.test(q) ? [q, q] : null);
    if (m) {
        const v: any = await yts({ videoId: m[1] }).catch(() => null);
        if (!v) throw err(404, 'Video YouTube tidak ditemukan');
        return [toVideo(v, m[1])];
    }
    const s: any = await yts(q);
    const all = (s?.videos || []).filter((x: any) => x?.videoId);
    if (!all.length) throw err(404, 'Lagu tidak ditemukan.');
    const ok = all.filter((x: any) => x.seconds > 0 && x.seconds <= MAX_SECONDS);
    return (ok.length ? ok : all).slice(0, 3).map((v: any) => toVideo(v));
}

async function downloadSource(id: string, file: string) {
    let last = '';
    for (let a = 0; a < 3; a++) {
        const r = await fetch(RELAY(id), { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(40000) });
        const ct = r.headers.get('content-type') || '';
        if (r.ok && r.body && /video|audio|octet/.test(ct)) {
            const len = Number(r.headers.get('content-length') || 0);
            if (len > MAX_SOURCE) throw err(413, 'File lagu terlalu besar');
            await pipeline(Readable.fromWeb(r.body as any), fs.createWriteStream(file));
            if (fs.statSync(file).size > 0) return;
        }
        last = `HTTP ${r.status}`;
        if (r.status === 404) break;
        await new Promise((x) => setTimeout(x, 1000 + a * 800));
    }
    throw err(502, `Gagal mengambil audio dari YouTube (${last})`);
}

// Sama dengan playch.js: mono 48 kHz, libopus 64k -> OGG PTT
async function toOggPtt(input: string, out: string) {
    await ff(['-y', '-i', input, '-vn', '-avoid_negative_ts', 'make_zero', '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '64k', '-f', 'ogg', out]);
}

// Waveform 64 titik (0-100) seperti generateWaveform di playch.js
async function waveformOf(input: string, samples = 64) {
    try {
        const raw = await ff(['-i', input, '-ac', '1', '-filter:a', 'aresample=8000', '-map', '0:a', '-c:a', 'pcm_s16le', '-f', 's16le', '-'], true);
        const data = new Int16Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 2));
        const block = Math.max(1, Math.floor(data.length / samples));
        const wf: number[] = [];
        for (let i = 0; i < samples; i++) {
            let sum = 0; const s = i * block; const e = Math.min(s + block, data.length);
            for (let j = s; j < e; j++) sum += Math.abs(data[j]);
            const avg = e > s ? sum / (e - s) : 0;
            wf.push(Math.min(100, Math.round((avg / 32768) * 100 * 3)));
        }
        return wf;
    } catch {
        return Array.from({ length: samples }, () => Math.floor(Math.random() * 40) + 10);
    }
}

async function convert(video: Video) {
    fs.mkdirSync(TMP, { recursive: true });
    const tag = `${video.id}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const src = path.join(TMP, `${tag}.mp4`);
    const ogg = path.join(TMP, `${tag}_ptt.ogg`);
    try {
        await Promise.all([downloadSource(video.id, src), getFfmpeg()]);
        await toOggPtt(src, ogg);
        safeDelete(src);
        const waveform = await waveformOf(ogg);
        const buffer = fs.readFileSync(ogg);
        return { video, buffer, waveform };
    } finally {
        safeDelete(src);
        safeDelete(ogg);
    }
}

async function build(q: string) {
    const list = await findVideos(q);
    let lastErr: any = null;
    for (const video of list) {
        if (video.seconds > MAX_SECONDS) { lastErr = err(413, `Durasi lagu maksimal ${MAX_SECONDS / 60} menit (lagu ini ${fmtDur(video.seconds)})`); continue; }
        try { return await convert(video); }
        catch (e: any) { lastErr = e; if (e?.status !== 502) break; }
    }
    throw lastErr || err(502, 'Gagal memproses lagu');
}

// Upload hasil ke CDN (DropToCDN) supaya bot bisa ambil tanpa konversi ulang
async function toCdn(buffer: Buffer, filename: string) {
    try {
        const form = new FormData();
        form.append('file', new Blob([buffer], { type: 'audio/ogg' }), filename);
        form.append('retention_days', '1');
        const key = String(process.env.DROPTOCDN_API_KEY || '').trim();
        const r = await fetch('https://api.droptocdn.com/v1/files', {
            method: 'POST', body: form, headers: key ? { Authorization: `Bearer ${key}` } : {}, signal: AbortSignal.timeout(25000)
        });
        const j: any = await r.json().catch(() => null);
        return r.ok && j?.url ? { url: j.url as string, expires_at: j.expires_at ?? null } : null;
    } catch { return null; }
}

const wantsFile = (req: Request) => /^(1|true|yes|ya|file)$/i.test(pick(req, 'direct', 'response'));

function sendFile(res: Response, buffer: Buffer, filename: string, waveform: number[], title: string) {
    const headers: Record<string, string> = {
        'Content-Type': 'audio/ogg; codecs=opus',
        'Content-Length': String(buffer.length),
        'Content-Disposition': `inline; filename="${filename}"`,
        'X-Waveform': Buffer.from(Uint8Array.from(waveform)).toString('base64'),
        'X-Title': encodeURIComponent(title).slice(0, 500),
        'X-Creator': CREATOR,
    };
    if (res.stream) {
        const body = new ReadableStream({ start(c) { c.enqueue(new Uint8Array(buffer)); c.close(); } });
        return res.stream(body as any, 200, headers);
    }
    res.set(headers);
    return res.status(200).send(buffer);
}

// GET/POST /download/playch?query=judul lagu  (atau link YouTube)
const playch = wrap(async (req, res) => {
    const q = pick(req, 'query', 'q', 'text', 'url');
    if (!q) return fail(res, 400, "Parameter 'query' diperlukan, contoh: ?query=judul lagu");
    const { video, buffer, waveform } = await build(q);
    const filename = `${safeName(video.title)}.ogg`;
    if (wantsFile(req)) return sendFile(res, buffer, filename, waveform, video.title);
    const cdn = await toCdn(buffer, filename);
    const base = req.baseUrl || BASE;
    const key = req.apiKey;
    return res.json({
        status: true, creator: CREATOR, channel: CHANNEL, message: 'Lagu siap dikirim sebagai PTT',
        result: {
            title: video.title,
            author: video.author,
            duration: video.seconds,
            duration_text: fmtDur(video.seconds),
            views: video.views,
            thumbnail: video.thumbnail,
            video_url: video.url,
            mimetype: 'audio/ogg; codecs=opus',
            ptt: true,
            size: buffer.length,
            waveform,
            waveform_base64: Buffer.from(Uint8Array.from(waveform)).toString('base64'),
            audio_url: cdn?.url || null,
            audio_expires_at: cdn?.expires_at || null,
            download_url: `${base}/download/playch?query=${encodeURIComponent(video.url)}&direct=true${key ? `&apikey=${encodeURIComponent(key)}` : ''}`,
        }
    });
});

export const playchRoutes: Record<string, Handler> = {
    playch,
};
