/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Helper umum untuk endpoint pindahan github.com/pam873853-source/Scrape (folder scrape)
 * - Semua respon JSON berisi creator "AyakaSync" + channel WhatsApp
 * - Link gambar/media dari pihak ketiga dilewatkan server Ayaka: <baseUrl>/download/proxy?t=...&apikey=...
 * - Respon gambar (PNG/WEBP) diberi header X-Creator: AyakaSync
 */
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { Request, Response } from './_types';
import { proxyUrl } from './scrapr/_handler';

export const CREATOR = 'AyakaSync';
export const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36';

export type Handler = (req: Request, res: Response) => any;

export const ok = (res: Response, result: any, message = 'Sukses') =>
    res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message, result });
export const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message });

export const q = (req: Request, ...names: string[]) => {
    for (const n of names) {
        const v = req.query?.[n] ?? req.body?.[n];
        if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
    }
    return '';
};
export const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
export const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

export const proxy = (req: Request, u: string, referer?: string, name?: string) =>
    u && /^https?:\/\//i.test(u) ? proxyUrl(req, u, referer, name) : u;

export function sendImage(res: Response, buf: Buffer, type = 'image/png') {
    res.set({ 'Content-Type': type, 'X-Creator': CREATOR, 'X-Channel': CHANNEL, ...(fontInfo && type === 'image/png' ? { 'X-Render': fontInfo } : {}) });
    return res.send(buf);
}

// Wrapper: error apa pun -> JSON standar dengan creator AyakaSync
export const wrap = (fn: Handler): Handler => async (req, res) => {
    try {
        return await fn(req, res);
    } catch (e: any) {
        const up = e?.response?.status;
        return fail(res, e?.code === 400 ? 400 : up ? 502 : 500, e?.message || 'Gagal memproses permintaan');
    }
};
export function bad(message: string) { const e: any = new Error(message); e.code = 400; return e; }

// ---------- cache JSON (dataset game, dll) ----------
const cache = new Map<string, { t: number; v: any }>();
export async function getJson(url: string, ttl = 6 * 3600e3, headers: Record<string, string> = {}) {
    const c = cache.get(url);
    if (c && Date.now() - c.t < ttl) return c.v;
    const { data } = await axios.get(url, { timeout: 15000, headers: { 'User-Agent': UA, ...headers } });
    cache.set(url, { t: Date.now(), v: data });
    return data;
}

export async function getBuffer(url: string, headers: Record<string, string> = {}, max = 15 * 1024 * 1024) {
    if (!/^https?:\/\//i.test(url)) throw bad('URL gambar harus diawali http:// atau https://');
    const r = await axios.get(url, { responseType: 'arraybuffer', timeout: 20000, maxContentLength: max, headers: { 'User-Agent': UA, ...headers } });
    const buf = Buffer.from(r.data);
    if (buf.length < 100) throw new Error('File dari URL kosong / tidak valid');
    return buf;
}

// ---------- render SVG -> PNG (resvg, font Noto Sans dibundel di /assets/fonts) ----------
let fontFiles: string[] | null = null;
export let fontInfo = '';
async function fonts() {
    if (fontFiles) return fontFiles;
    const out: string[] = [];
    const dirs = [path.join(process.cwd(), 'assets', 'fonts'), '/var/task/assets/fonts', path.join(__dirname_safe(), '..', '..', 'assets', 'fonts')];
    fontInfo = '';
    for (const f of ['NotoSans-Regular.ttf', 'NotoSans-Bold.ttf']) {
        let file = '';
        for (const d of dirs) { const p = path.join(d, f); if (fs.existsSync(p)) { file = p; break; } }
        if (!file) try {
            const b = await getBuffer(`https://raw.githubusercontent.com/notofonts/notofonts.github.io/main/fonts/NotoSans/hinted/ttf/${f}`);
            file = path.join('/tmp', f); fs.writeFileSync(file, b);
        } catch (e) { /* abaikan */ }
        if (file) out.push(file);
        fontInfo += `${f}:${file ? 'ok' : 'gagal'};`;
    }
    if (out.length) fontFiles = out;
    return out;
}
function __dirname_safe() { try { return path.dirname(new URL(import.meta.url).pathname); } catch (e) { return process.cwd(); } }
export async function svgToPng(svg: string): Promise<Buffer> {
    const { Resvg } = await import('@resvg/resvg-js');
    const r = new Resvg(svg, {
        font: { fontFiles: await fonts(), loadSystemFonts: false, defaultFontFamily: 'Noto Sans', sansSerifFamily: 'Noto Sans' } as any
    });
    return Buffer.from(r.render().asPng());
}
export const esc = (s: any) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
// Bungkus teks per kata (perkiraan lebar karakter)
export function wrapLines(text: string, maxChars: number, maxLines = 12) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let cur = '';
    for (let w of words) {
        while (w.length > maxChars) { if (cur) { lines.push(cur); cur = ''; } lines.push(w.slice(0, maxChars)); w = w.slice(maxChars); }
        const t = cur ? cur + ' ' + w : w;
        if (t.length > maxChars && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines.slice(0, maxLines);
}
export async function toDataUri(buf: Buffer, size?: number) {
    const sharp = (await import('sharp')).default;
    let img = sharp(buf).rotate();
    if (size) img = img.resize(size, size, { fit: 'cover' });
    return 'data:image/jpeg;base64,' + (await img.jpeg({ quality: 88 }).toBuffer()).toString('base64');
}
export const timeWIB = () => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).replace('.', ':');
