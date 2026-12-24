/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Wink AI — AI UHD / HD video, Super Resolution foto, restorasi foto lama, hapus teks/watermark, dll.
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Base: https://vesdk.meitu.com (Wink by Meitu) — dipindah dari github.com/Fanzadigital/Wink-AI (wink.js)
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: tanpa login / cookie, server Wink memakai device id (gid) tamu yang dibuat otomatis.
 *       Hasil (foto/video) dilewatkan server Ayaka sendiri: <baseUrl>/download/proxy?t=...&apikey=<api key kamu>.
 *       Batas waktu Vercel 60 detik: kalau task belum selesai, endpoint mengembalikan msg_id
 *       lalu cek hasilnya di <baseUrl>/tools/wink-progress?msg_id=...&apikey=<api key kamu>.
 */
import crypto from 'crypto';
import fs from 'fs';
import { Request, Response } from '../_types';
import { CREATOR, CHANNEL, q, proxy } from '../_ayaka';

type Handler = (req: Request, res: Response) => any;

const SOURCE = 'https://wink.ai/';
const BASE = 'https://vesdk.meitu.com';
const SIGN_ID = '6363893335161044992';
const WEB_CLIENT_ID = '1189857476';
const UPLOAD_SIGN_ID = '6184556760494309377';
const VIDEO_TYPE = 'vesdk-wink-video';
const PHOTO_TYPE = 'vesdk-wink-photo';
const APP_VERSION = '3.22.5';
const UA = 'okhttp/4.12.0';
const STRATEGY_HOSTS = ['https://strategy.app.meitudata.com/', 'https://strategy-secondary.app.meituyun.com/'];
const SECRETS: Record<string, string> = { [SIGN_ID]: 'Emgp*Euwy+$f8#bT', [UPLOAD_SIGN_ID]: 'aTq3qEh_1ILmsPIt' };
const GID_CACHE = '/tmp/.ayaka_wink_gid';
const WAIT_MS = 45000;               // tunggu hasil maks. 45 detik (Vercel maxDuration 60 detik)
const MAX_INPUT = 50 * 1024 * 1024;  // file input maks. 50 MB
const MAX_B64 = 4 * 1024 * 1024;     // batas body Vercel ~4.5 MB

const MODES: Record<string, number> = { hd: 1, superhd: 2, portrait: 3, uhd: 4 };

type Feature = { type: string; media: 'photo' | 'video'; title: string; note?: string; params?: Record<string, string>; gears?: Record<string, string>; aliases?: string[] };
const FEATURES: Record<string, Feature> = {
    'quality-hd': { type: '2', media: 'photo', title: 'Quality HD', note: 'upscale foto 2x', aliases: ['hd-photo', 'upscale'] },
    'super-res': { type: '6', media: 'photo', title: 'Super resolution (foto)', params: { sr_mode: '1' }, gears: { '1080p': '1', '2k': '2', '4k': '3', '8k': '4' }, note: 'gear: 1080p, 2k, 4k, 8k', aliases: ['super', 'sr'] },
    'portrait-enhance': { type: '10', media: 'photo', title: 'Portrait enhance', aliases: ['portrait'] },
    'color-enhance': { type: '11', media: 'photo', title: 'Color boost', note: 'hasil MP4 1 frame', aliases: ['color-boost', 'vivid'] },
    'color-unify': { type: '12', media: 'photo', title: 'Color unify', note: 'upscale ~3.3x + tone', aliases: ['white-balance'] },
    'night-enhance': { type: '14', media: 'photo', title: 'Night enhance', aliases: ['night'] },
    denoise: { type: '8', media: 'photo', title: 'Denoise', aliases: ['noise'] },
    'text-erase': { type: '15', media: 'photo', title: 'Hapus teks', aliases: ['remove-text'] },
    'concert-restore': { type: '73', media: 'photo', title: 'Concert restore' },
    'face-hd': { type: '90', media: 'photo', title: 'Face HD', note: 'hasil MP4 singkat' },
    'head-wrap': { type: '91', media: 'photo', title: 'Head wrap' },
    'cinematic-photo': { type: '126', media: 'photo', title: 'Cinematic restore (foto)' },
    'de-gray': { type: '124', media: 'photo', title: 'De-gray color adjust', note: 'upscale foto 2x' },
    'old-photo-restore': { type: '174', media: 'photo', title: 'Restorasi foto lama', aliases: ['old-photo', 'restore'] },
    'night-enhance-video': { type: '13', media: 'video', title: 'Night enhance (video)', aliases: ['night-video'] },
    'super-res-video': { type: '4', media: 'video', title: 'Super resolution 1080P (video)', params: { sr_mode: '1' }, gears: { '1080p': '1' }, aliases: ['super-video'] },
    'frame-interpolation': { type: '3', media: 'video', title: 'Frame interpolation', aliases: ['frames', 'interpolate'] },
    'color-enhance-video': { type: '9', media: 'video', title: 'Color boost (video)' },
    'watermark-erase': { type: '5', media: 'video', title: 'Hapus watermark (video)', aliases: ['remove-watermark'] },
    'expand-video': { type: '36', media: 'video', title: 'AI expand (video)', aliases: ['ai-expand'] },
    cutout: { type: '44', media: 'video', title: 'Video cutout', aliases: ['bg-remove'] },
};
const ALIASES: Record<string, string> = {};
for (const [k, f] of Object.entries(FEATURES)) for (const a of f.aliases || []) ALIASES[a] = k;

// quality level -> key polling quality_ai_params
const LEVEL_POLLING: Record<string, number> = { 'v1': 1, 'v2': 11, 'v3': 13, 'v4': 54, 'p1': 2, 'p2': 12, 'p3': 24 };

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, source: SOURCE, message });
const send = (res: Response, result: any, message = 'Sukses') =>
    res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message, source: SOURCE, result });
const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) { return fail(res, Number(e?.status) || (e?.name === 'TimeoutError' || e?.name === 'AbortError' ? 504 : 502), e?.message || 'Gagal memproses Wink AI'); }
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const randHex = (n: number) => crypto.randomBytes(n).toString('hex');
const randomGid = () => String(Math.floor(1e9 + Math.random() * 9e9));
const parseJson = (t: string) => { try { return JSON.parse(t); } catch { return null; } };

// ---------- signature ----------
function md5NibbleSwapHex(buf: Buffer) {
    let out = '';
    for (const b of crypto.createHash('md5').update(buf).digest()) out += (b & 0x0f).toString(16) + (b >> 4).toString(16);
    return out;
}
function pathOf(p: string) {
    if (p.startsWith('/v')) { const i = p.indexOf('/', 2); return i !== -1 ? p.slice(i + 1) : p; }
    return p.startsWith('/') ? p.slice(1) : p;
}
function sign(urlPath: string, values: string[], clientId: string) {
    const ts = String(Date.now());
    const parts = [Buffer.from(pathOf(urlPath))];
    for (const v of values.map(String).slice().sort()) parts.push(Buffer.from(v));
    parts.push(Buffer.from(SECRETS[clientId] || ''), Buffer.from(ts));
    return { sig: md5NibbleSwapHex(Buffer.concat(parts)), sigTime: ts, sigVersion: '1.2' };
}

// ---------- device id (gid) tamu ----------
const GID_APP_KEY = Buffer.from('844506C7C008CF1B', 'hex');
const GID_RSA_PUB = crypto.createPublicKey({
    key: Buffer.from('MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCIG21isWaUasAwETI38MyRC6mSW4iibBzBD08Pco3Kz/4f+bP39zLT7NACtVtQ3C1L20g99r2OStlcPrzWs76GnjR6ypsMNh8SxWI4w72IEuyF4yoaQKHYNmiQDApM8IlkPIdEN8NptVLNkKk5XyVj/cP/KCzRy0Ig4qbak5VFgQIDAQAB', 'base64'),
    format: 'der', type: 'spki',
});
const GID_HOSTS = ['https://gondar.meitustat.com', 'https://gm.meiba.com', 'https://gm.meitubase.com'];

function makeGuuid() {
    const u = crypto.randomUUID();
    let c = 0xffffffff;
    for (const ch of Buffer.from(('tatstm01' + u).toLowerCase())) { c ^= ch; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); }
    return 'a0' + ((c ^ 0xffffffff) >>> 0).toString(16) + '-' + u;
}
function gidPayload() {
    const empty = { imei: '', iccid: '', android_id: '', mac_addr: '', advertising_id: '', g_uuid: '', vaid: '', oaid: '', aaid: '', model: '', deviceInitTime: '' };
    return {
        gid: '', sdk_version: '7.12.11', old_info: empty,
        current_info: { ...empty, android_id: randHex(8), g_uuid: makeGuuid(), model: 'Pixel 6', deviceInitTime: '0' },
        device_info: { device_model: 'Pixel 6', brand: 'Google', os_type: 'Android', os_version: '14', carrier: '', network: 'wifi', cpu_processor: '', cpu_abis: '[arm64-v8a]' },
        android_update_count: '', p_ver: 1, old_token: '',
    };
}
async function mintGid(): Promise<string | null> {
    const aesKey = crypto.randomBytes(16), aesIv = crypto.randomBytes(16);
    const c = crypto.createCipheriv('aes-128-cbc', aesKey, aesIv);
    const body = Buffer.concat([c.update(Buffer.from(JSON.stringify(gidPayload()))), c.final()]);
    const ts = Date.now();
    const forSign = Buffer.concat([Buffer.alloc(8), body]); forSign.writeBigUInt64BE(BigInt(ts), 0);
    const md5 = crypto.createHash('md5').update(forSign).digest();
    const rsa = crypto.publicEncrypt({ key: GID_RSA_PUB, padding: crypto.constants.RSA_PKCS1_PADDING }, aesKey);
    const hdr = Buffer.alloc(2 + GID_APP_KEY.length + 8 + md5.length + aesIv.length + rsa.length);
    let o = 0;
    hdr.writeUInt16BE(1, o); o += 2; GID_APP_KEY.copy(hdr, o); o += GID_APP_KEY.length;
    hdr.writeBigUInt64BE(BigInt(ts), o); o += 8; md5.copy(hdr, o); o += md5.length; aesIv.copy(hdr, o); o += aesIv.length; rsa.copy(hdr, o);
    const head = Buffer.alloc(7); head.writeUInt8(4, 0); head.writeInt32BE(7 + hdr.length + body.length, 1); head.writeInt16BE(hdr.length, 5);
    const frame = Buffer.concat([head, hdr, body]);
    for (const h of GID_HOSTS) {
        try {
            const r = await fetch(h + '/refresh_gid', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: frame, signal: AbortSignal.timeout(8000) });
            const buf = Buffer.from(await r.arrayBuffer());
            if (buf.length < 8) continue;
            const total = buf.readInt32BE(0), s = buf.readInt16BE(4), state = buf.readInt16BE(6);
            if (state !== 1 && state !== 2) continue;
            const off = 8 + (s - 2);
            const d = crypto.createDecipheriv('aes-128-cbc', aesKey, aesIv);
            const json = parseJson(Buffer.concat([d.update(buf.subarray(off, off + (total - s - 6))), d.final()]).toString());
            if (json?.gid) return String(json.gid);
        } catch { /* coba host berikutnya */ }
    }
    return null;
}
let memGid: string | null = null;
async function getGid() {
    if (memGid) return memGid;
    try { const c = fs.readFileSync(GID_CACHE, 'utf8').trim(); if (c) return (memGid = c); } catch { /* belum ada */ }
    memGid = (await mintGid()) || randomGid();
    try { fs.writeFileSync(GID_CACHE, memGid); } catch { /* abaikan */ }
    return memGid;
}
async function renewGid() {
    memGid = (await mintGid()) || randomGid();
    try { fs.writeFileSync(GID_CACHE, memGid); } catch { /* abaikan */ }
    return memGid;
}

// ---------- API Wink ----------
async function api(method: 'GET' | 'POST', urlPath: string, extra: [string, string][], gid: string) {
    const m = new Map<string, string>([
        ['client_id', WEB_CLIENT_ID], ['version', APP_VERSION], ['vesdk_version', '7.11.4'], ['client_language', 'zh_CN'],
        ['client_os', '14'], ['client_model', 'Pixel 6'], ['client_network', 'wifi'], ['client_channel_id', 'official'],
        ['invoke_from', '1'], ['gid', gid], ['client_timestamp', String(Date.now())],
    ]);
    for (const [k, v] of extra) m.set(k, v);
    const params = [...m.entries()];
    const { sig, sigTime, sigVersion } = sign(urlPath, params.map(([, v]) => v), SIGN_ID);
    const qs = new URLSearchParams([...params, ['sig', sig], ['sigTime', sigTime], ['sigVersion', sigVersion]]).toString();
    const headers: Record<string, string> = { 'User-Agent': UA, 'MT-User-Agent': `mtxx-${APP_VERSION}-Pixel 6-android-14 VESDK/7.11.4 ${UA}`, Accept: 'application/json' };
    const init: RequestInit = { method, headers, signal: AbortSignal.timeout(20000) };
    if (method === 'POST') { headers['Content-Type'] = 'application/x-www-form-urlencoded'; init.body = qs; }
    const r = await fetch(`${BASE}/${urlPath.replace(/^\//, '')}${method === 'GET' ? `?${qs}` : ''}`, init);
    const text = await r.text();
    return { status: r.status, body: text, json: parseJson(text) || { meta: { code: -1, error: text.slice(0, 200) } } };
}

// ---------- info media (ukuran foto / video MP4) ----------
function jpegSize(b: Buffer) {
    if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
    let i = 2;
    while (i + 9 < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const mk = b[i + 1];
        if (mk === 0xd8 || mk === 0x01 || (mk >= 0xd0 && mk <= 0xd7)) { i += 2; continue; }
        const len = b.readUInt16BE(i + 2);
        if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
        if (mk === 0xda || mk === 0xd9) break;
        i += 2 + len;
    }
    return null;
}
const pngSize = (b: Buffer) => b.length >= 24 && b.readUInt32BE(0) === 0x89504e47 ? { width: b.readUInt32BE(16), height: b.readUInt32BE(20) } : null;
function webpSize(b: Buffer) {
    if (b.length < 30 || b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
    const t = b.toString('ascii', 12, 16);
    if (t === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (t === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (t === 'VP8L') { const v = b.readUInt32LE(21); return { width: (v & 0x3fff) + 1, height: ((v >> 14) & 0x3fff) + 1 }; }
    return null;
}
function box(b: Buffer, pos: number, end: number) {
    if (pos + 8 > end) return null;
    let size = b.readUInt32BE(pos); const type = b.toString('ascii', pos + 4, pos + 8); let header = 8;
    if (size === 1) { if (pos + 16 > end) return null; size = Number(b.readBigUInt64BE(pos + 8)); header = 16; }
    else if (size === 0) size = end - pos;
    if (size < header || pos + size > end) return null;
    return { type, start: pos, header, end: pos + size };
}
function parseMp4(b: Buffer) {
    const root = box(b, 0, b.length);
    if (!root || root.type !== 'ftyp') return null;
    const info: any = { timescale: 0, duration: 0, tracks: [] as any[] };
    const containers = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf', 'udta']);
    const walk = (start: number, end: number) => {
        let pos = start;
        while (pos + 8 <= end) {
            const x = box(b, pos, end); if (!x) break;
            const bd = x.start + x.header; const tr = info.tracks[info.tracks.length - 1];
            try {
                if (x.type === 'mvhd') { const v1 = b[bd] === 1; info.timescale = b.readUInt32BE(bd + (v1 ? 20 : 12)); info.duration = v1 ? Number(b.readBigUInt64BE(bd + 24)) : b.readUInt32BE(bd + 16); }
                else if (x.type === 'tkhd') { const off = b[bd] === 1 ? 88 : 76; info.tracks.push({ width: Math.round(b.readUInt32BE(bd + off) / 65536), height: Math.round(b.readUInt32BE(bd + off + 4) / 65536) }); }
                else if (x.type === 'hdlr' && tr) tr.handler = b.toString('ascii', bd + 8, bd + 12);
                else if (x.type === 'mdhd' && tr) tr.timescale = b.readUInt32BE(bd + (b[bd] === 1 ? 20 : 12));
                else if (x.type === 'stts' && tr && b.readUInt32BE(bd + 4) > 0) tr.delta = b.readUInt32BE(bd + 12);
                else if (x.type === 'stsz' && tr) tr.frames = b.readUInt32BE(bd + 8);
            } catch { /* box rusak, lewati */ }
            if (containers.has(x.type)) walk(bd, x.end);
            pos = x.end;
        }
    };
    walk(root.end, b.length);
    const v = info.tracks.find((t: any) => t.handler === 'vide');
    if (!v) return null;
    const duration = info.timescale > 0 ? Math.round((info.duration / info.timescale) * 1000) : 0;
    let fps = 0;
    if (v.timescale > 0 && v.delta > 0) fps = v.timescale / v.delta;
    else if (v.frames > 0 && duration > 0) fps = v.frames / (duration / 1000);
    return { width: v.width, height: v.height, duration, fps: Math.round(fps * 1000) / 1000, frames: v.frames || 0 };
}
function inspectMedia(b: Buffer) {
    const jpg = jpegSize(b), png = jpg ? null : pngSize(b), webp = jpg || png ? null : webpSize(b);
    const s = jpg || png || webp;
    if (s) return { kind: 'photo', mime: jpg ? 'image/jpeg' : png ? 'image/png' : 'image/webp', ext: jpg ? 'jpg' : png ? 'png' : 'webp', ...s, size: b.length };
    const mp4 = parseMp4(b);
    if (mp4) return { kind: 'video', mime: 'video/mp4', ext: 'mp4', ...mp4, size: b.length };
    return null;
}

// ---------- upload ke storage Wink ----------
async function upload(data: Buffer, info: any) {
    const type = info.kind === 'video' ? VIDEO_TYPE : PHOTO_TYPE;
    const params: [string, string][] = [['app', 'vesdk'], ['type', type], ['count', '1'], ['version', '1.2.0.9'], ['app_version', APP_VERSION], ['support_s3_upload', 'true'], ['suffix', info.ext], ['platform', 'android']];
    const { sig, sigTime, sigVersion } = sign('upload/policy', params.map(([, v]) => v), UPLOAD_SIGN_ID);
    const qs = new URLSearchParams([...params, ['sig', sig], ['sigTime', sigTime], ['sigVersion', sigVersion]]).toString();
    let policy: any = null, lastErr = '';
    for (const h of STRATEGY_HOSTS) {
        try {
            const r = await fetch(h + 'upload/policy?' + qs, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) });
            const t = await r.text(); const j = parseJson(t);
            if (Array.isArray(j) && j[0]) { policy = j[0]; break; }
            lastErr = t.slice(0, 200);
        } catch (e: any) { lastErr = e?.message || String(e); }
    }
    if (!policy) throw err(502, 'Gagal meminta izin upload Wink: ' + lastErr);

    const filename = `ayaka.${info.ext}`;
    if ((policy.order || ['qiniu']).includes('qiniu') && policy.qiniu) {
        const qi = policy.qiniu;
        const boundary = '----ayaka' + randHex(12);
        const body = Buffer.concat([
            Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="token"\r\n\r\n${qi.token}\r\n--${boundary}\r\nContent-Disposition: form-data; name="key"\r\n\r\n${qi.key}\r\n`),
            Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${info.mime}\r\n\r\n`),
            data, Buffer.from(`\r\n--${boundary}--\r\n`),
        ]);
        const r = await fetch((qi.url || 'https://up-qagw.meitudata.com') + '/', { method: 'POST', headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}`, 'User-Agent': UA }, body, signal: AbortSignal.timeout(30000) });
        const t = await r.text(); const j = parseJson(t);
        if (j?.url) return j.url as string;
        throw err(502, 'Upload ke Wink gagal: ' + t.slice(0, 200));
    }
    const oss = policy.oss;
    if (oss?.credentials) {
        const date = new Date().toISOString().replace(/[-:]|\.\d{3}/g, ''); const dateShort = date.slice(0, 8);
        const host = String(oss.url || 'https://upload.meitudata.com').replace(/^https?:\/\//, '');
        const md5 = crypto.createHash('md5').update(data).digest('base64');
        const scope = `${dateShort}/${oss.region}/oss/aliyun_v4_request`;
        const canonical = ['PUT', '/' + oss.key, '', `content-md5:${md5}\nhost:${host}\nx-oss-date:${date}\nx-oss-security-token:${oss.credentials.session_token}\n`, 'content-md5;host;x-oss-date;x-oss-security-token', crypto.createHash('sha256').update(data).digest('hex')].join('\n');
        const toSign = ['OSS4-HMAC-SHA256', date, scope, crypto.createHash('sha256').update(canonical).digest('hex')].join('\n');
        const hmac = (k: any, s: string) => crypto.createHmac('sha256', k).update(s).digest();
        const key = hmac(hmac(hmac(hmac('aliyun_v4' + oss.credentials.secret_key, dateShort), oss.region), 'oss'), 'aliyun_v4_request');
        const signature = crypto.createHmac('sha256', key).update(toSign).digest('hex');
        const r = await fetch(`https://${host}/${oss.key}`, {
            method: 'PUT', body: data, signal: AbortSignal.timeout(30000),
            headers: { 'Content-MD5': md5, 'x-oss-date': date, 'x-oss-security-token': oss.credentials.session_token, 'x-oss-content-sha256': 'UNSIGNED-PAYLOAD', Authorization: `OSS4-HMAC-SHA256 Credential=${oss.credentials.access_key}/${scope}, Signature=${signature}` },
        });
        if (r.ok) return (oss.access_url || `https://${host}/${oss.key}`) as string;
        throw err(502, 'Upload ke Wink gagal: HTTP ' + r.status);
    }
    throw err(502, 'Provider upload Wink tidak tersedia');
}

// ---------- task ----------
function buildDelivery(src: string, info: any, feature: (Feature & { key: string }) | null, level: number) {
    const base: Record<string, string> = { source_url: src, media_info: '{}', j420_trans: '0' };
    if (feature) {
        const f: Record<string, string> = { type: feature.type, ...base, width: String(info.width || 0), height: String(info.height || 0), size: String(info.size || 0) };
        if (feature.media === 'video') Object.assign(f, { duration: String(info.duration || 0), fps: String(info.fps || 0), frames: String(info.frames || 0), orientation_tag: '0' });
        return Object.assign(f, feature.params || {});
    }
    const video = info.kind === 'video';
    const key = LEVEL_POLLING[(video ? 'v' : 'p') + level];
    const p: any = {};
    if (!video && [1, 2, 3].includes(level)) p.return_ext = 1;
    return {
        type: video ? '22' : '23', ...base,
        quality_ai_params: JSON.stringify(key != null ? { [String(key)]: p } : {}),
        ext_params: JSON.stringify({ operationList: [{ type: 1, level }] }),
    };
}
async function deliver(fields: Record<string, string>) {
    let gid = await getGid();
    for (let i = 0; i < 5; i++) {
        const d = await api('POST', '/meitu_ai/delivery', Object.entries(fields), gid);
        const code = d.json?.meta?.code;
        if (d.status === 200 && code === 0) {
            const msgId = d.json?.response?.msg_id || d.json?.response?.msgId;
            if (!msgId) throw err(502, 'Server Wink tidak mengembalikan msg_id');
            return { msgId: String(msgId), gid };
        }
        if (code === 1999) { gid = i === 0 ? await renewGid() : randomGid(); await sleep(800 + i * 700); continue; } // antrean penuh -> ganti gid
        throw err(502, `Task Wink ditolak: ${d.json?.meta?.error || d.json?.meta?.msg || 'HTTP ' + d.status}`);
    }
    throw err(503, 'Antrean Wink sedang penuh, coba lagi beberapa saat lagi');
}
async function query(msgId: string, gid: string) {
    const r = (await api('GET', '/meitu_ai/query', [['msg_id', msgId], ['invoke_from', '1']], gid)).json?.response || {};
    if (r.media_info_list?.length && r.error_code === 0) return { state: 'done', item: r.media_info_list[0], r };
    if (r.error_code && r.error_code !== 0 && r.error_code !== 29901) return { state: 'failed', r };
    return { state: r.error_code === 29901 ? 'queued' : 'processing', r };
}
const progressUrl = (req: Request, msgId: string) =>
    `${req.baseUrl || 'https://ayakasync-am.my.id/api/v1'}/tools/wink-progress?msg_id=${encodeURIComponent(msgId)}${req.apiKey ? `&apikey=${encodeURIComponent(req.apiKey)}` : ''}`;
function doneResult(req: Request, item: any, extra: any) {
    const url = String(item.media_data || '');
    if (!/^https?:\/\//i.test(url)) throw err(502, 'Hasil Wink tidak berisi URL media');
    const p = item.media_profiles || {};
    return { ...extra, state: 'done', width: p.media_data_width ?? null, height: p.media_data_height ?? null, size: p.media_data_size ?? null, url: proxy(req, url, undefined, `wink_${extra.mode || 'result'}.${(url.split('?')[0].match(/\.([a-z0-9]{2,5})$/i) || [, 'jpg'])[1].toLowerCase()}`), urlOriginal: url };
}

// ---------- input ----------
async function readInput(req: Request) {
    const url = q(req, 'url', 'link');
    let buf: Buffer;
    if (url) {
        if (!/^https?:\/\//i.test(url)) throw err(400, "Parameter 'url' harus diawali http:// atau https://");
        const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
        if (!r.ok) throw err(400, `Gagal mengambil file dari URL (HTTP ${r.status})`);
        if (Number(r.headers.get('content-length') || 0) > MAX_INPUT) throw err(400, 'File maksimal 50 MB');
        buf = Buffer.from(await r.arrayBuffer());
    } else {
        const raw = q(req, 'image', 'file', 'base64');
        if (!raw) throw err(400, "Parameter 'url' (link foto/video) wajib diisi, atau kirim POST { image: base64 }");
        const m = raw.match(/^data:[^;]+;base64,(.*)$/s);
        buf = Buffer.from(m ? m[1] : raw, 'base64');
        if (buf.length > MAX_B64) throw err(400, 'File base64 maksimal 4 MB, untuk file besar gunakan parameter url');
    }
    if (buf.length > MAX_INPUT) throw err(400, 'File maksimal 50 MB');
    const info = inspectMedia(buf);
    if (!info) throw err(400, 'File harus foto JPG/PNG/WEBP atau video MP4');
    return { buf, info };
}
function resolveFeature(req: Request) {
    const name = q(req, 'feature', 'fitur').toLowerCase();
    if (!name) return null;
    const key = ALIASES[name] || name;
    const f = FEATURES[key];
    if (!f) throw err(400, `Feature "${name}" tidak dikenal. Lihat daftar di /tools/wink-features`);
    const out = { key, ...f, params: { ...(f.params || {}) } };
    const gear = q(req, 'gear').toLowerCase();
    if (gear) {
        if (!f.gears) throw err(400, `Feature "${key}" tidak punya gear`);
        if (!f.gears[gear]) throw err(400, `Gear "${gear}" tidak dikenal (pilihan: ${Object.keys(f.gears).join(', ')})`);
        out.params.sr_mode = f.gears[gear];
    }
    return out;
}

// GET /tools/wink?url=...&mode=uhd|hd|superhd|portrait&feature=...&gear=...
const wink: Handler = wrap(async (req, res) => {
    let feature = resolveFeature(req);
    const mode = (q(req, 'mode') || 'uhd').toLowerCase();
    if (!feature && MODES[mode] == null) throw err(400, `Parameter 'mode' harus salah satu: ${Object.keys(MODES).join(', ')}`);
    const { buf, info } = await readInput(req);
    const video = info.kind === 'video';
    if (feature && feature.media !== info.kind) throw err(400, `Feature "${feature.key}" khusus ${feature.media === 'video' ? 'video' : 'foto'}, tapi file yang dikirim ${video ? 'video' : 'foto'}`);
    let level = MODES[mode] ?? 1;
    // AI UHD hanya untuk video -> foto memakai Super Resolution (default 4K)
    if (!feature && !video && level === 4) {
        const g = q(req, 'gear').toLowerCase() || '4k';
        const sr = FEATURES['super-res'];
        if (!sr.gears![g]) throw err(400, `Gear "${g}" tidak dikenal (pilihan: ${Object.keys(sr.gears!).join(', ')})`);
        feature = { key: 'super-res', ...sr, params: { sr_mode: sr.gears![g] } };
    }
    const label = feature ? feature.key : mode;
    const src = await upload(buf, info);
    const { msgId, gid } = await deliver(buildDelivery(src, info, feature, level));
    const meta = { mode: label, media: info.kind, input: { width: info.width, height: info.height, size: info.size }, msg_id: msgId };

    const deadline = Date.now() + WAIT_MS;
    while (Date.now() < deadline) {
        await sleep(3000);
        const s = await query(msgId, gid);
        if (s.state === 'done') return send(res, doneResult(req, s.item, meta));
        if (s.state === 'failed') throw err(502, `Task Wink gagal: ${s.r.error_code} ${s.r.error_msg || ''}`.trim());
    }
    return send(res, { ...meta, state: 'processing', progress: progressUrl(req, `${msgId}.${gid}`) }, 'Masih diproses, cek hasilnya lewat link progress');
});

// GET /tools/wink-progress?msg_id=...
const winkProgress: Handler = wrap(async (req, res) => {
    const raw = q(req, 'msg_id', 'id');
    if (!raw) throw err(400, "Parameter 'msg_id' wajib diisi (dari hasil /tools/wink)");
    const i = raw.lastIndexOf('.');
    const msgId = i > 0 ? raw.slice(0, i) : raw;
    const gid = i > 0 ? raw.slice(i + 1) : await getGid();
    const s = await query(msgId, gid);
    if (s.state === 'done') return send(res, doneResult(req, s.item, { msg_id: raw }));
    if (s.state === 'failed') throw err(502, `Task Wink gagal: ${s.r.error_code} ${s.r.error_msg || ''}`.trim());
    return send(res, { msg_id: raw, state: s.state, progress: progressUrl(req, raw) }, s.state === 'queued' ? 'Masih antre' : 'Masih diproses');
});

// GET /tools/wink-features
const winkFeatures: Handler = wrap(async (_req, res) => send(res, {
    modes: { uhd: 'AI UHD (video) / Super Resolution 4K (foto)', hd: 'HD', superhd: 'Super HD', portrait: 'Portrait' },
    features: Object.entries(FEATURES).map(([key, f]) => ({ key, media: f.media, title: f.title, note: f.note || '', gears: f.gears ? Object.keys(f.gears) : [], aliases: f.aliases || [] })),
}));

export const winkRoutes: Record<string, Handler> = { 'wink': wink, 'wink-progress': winkProgress, 'wink-features': winkFeatures };
