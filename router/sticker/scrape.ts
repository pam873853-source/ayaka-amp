/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint sticker pindahan dari github.com/pam873853-source/Scrape (scrape/sticker)
 * Output: WebP 512x512 siap dipakai sebagai stiker WhatsApp (dengan metadata pack/author).
 */
import type { Request, Response } from 'express';
import sharp from 'sharp';
import { q, wrap, bad, sendImage, getBuffer, CREATOR, CHANNEL } from '../_ayaka';
import { bratPng } from '../maker/scrape';

// ---------- EXIF stiker WhatsApp ----------
function stickerExif(pack: string, author: string) {
    const json = Buffer.from(JSON.stringify({
        'sticker-pack-id': `ayakasync-${Date.now()}`, 'sticker-pack-name': pack, 'sticker-pack-publisher': author,
        'android-app-store-link': CHANNEL, 'ios-app-store-link': CHANNEL, emojis: ['']
    }), 'utf8');
    const head = Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]);
    head.writeUInt32LE(json.length, 14);
    return Buffer.concat([head, json]);
}

// Sisipkan chunk EXIF ke WebP (mengubah ke format VP8X bila perlu)
function addExif(webp: Buffer, exif: Buffer): Buffer {
    if (webp.toString('ascii', 0, 4) !== 'RIFF' || webp.toString('ascii', 8, 12) !== 'WEBP') throw new Error('Bukan WebP');
    const chunks: { id: string; data: Buffer }[] = [];
    let off = 12;
    while (off + 8 <= webp.length) {
        const id = webp.toString('ascii', off, off + 4);
        const size = webp.readUInt32LE(off + 4);
        chunks.push({ id, data: webp.subarray(off + 8, off + 8 + size) });
        off += 8 + size + (size & 1);
    }
    const out = chunks.filter(c => c.id !== 'EXIF');
    let vp8x = out.find(c => c.id === 'VP8X');
    if (!vp8x) {
        // hitung dimensi dari VP8 / VP8L
        let w = 512, h = 512;
        const v = out.find(c => c.id === 'VP8 ' || c.id === 'VP8L');
        if (v?.id === 'VP8 ') { w = v.data.readUInt16LE(6) & 0x3fff; h = v.data.readUInt16LE(8) & 0x3fff; }
        else if (v?.id === 'VP8L') { const b = v.data.readUInt32LE(1); w = (b & 0x3fff) + 1; h = ((b >> 14) & 0x3fff) + 1; }
        const d = Buffer.alloc(10);
        d.writeUIntLE(w - 1, 4, 3); d.writeUIntLE(h - 1, 7, 3);
        if (out.some(c => c.id === 'ALPH') || v?.id === 'VP8L') d[0] |= 0x10;
        vp8x = { id: 'VP8X', data: d };
        out.unshift(vp8x);
    }
    vp8x.data = Buffer.from(vp8x.data);
    vp8x.data[0] |= 0x08; // flag EXIF
    out.push({ id: 'EXIF', data: exif });
    const parts: Buffer[] = [];
    for (const c of out) {
        const h = Buffer.alloc(8); h.write(c.id, 0, 'ascii'); h.writeUInt32LE(c.data.length, 4);
        parts.push(h, c.data);
        if (c.data.length & 1) parts.push(Buffer.alloc(1));
    }
    const body = Buffer.concat(parts);
    const riff = Buffer.alloc(12); riff.write('RIFF', 0, 'ascii'); riff.writeUInt32LE(body.length + 4, 4); riff.write('WEBP', 8, 'ascii');
    return Buffer.concat([riff, body]);
}

const meta = (req: Request) => ({ pack: (q(req, 'pack', 'packname') || CREATOR).slice(0, 60), author: (q(req, 'author') || CHANNEL).slice(0, 120) });
const send = (req: Request, res: Response, webp: Buffer) => { const m = meta(req); return sendImage(res, addExif(webp, stickerExif(m.pack, m.author)), 'image/webp'); };

async function toSticker(input: Buffer, fit: 'contain' | 'cover' | 'fill' = 'contain') {
    const md = await sharp(input, { animated: true }).metadata();
    const anim = (md.pages || 1) > 1;
    return sharp(input, { animated: anim })
        .resize(512, 512, { fit, background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .webp({ quality: anim ? 50 : 80, effort: 4, loop: 0 })
        .toBuffer();
}
const imageUrl = (req: Request, ex: string) => { const u = q(req, 'url', 'image'); if (!/^https?:\/\//i.test(u)) throw bad(`Parameter 'url' (link gambar) wajib diisi. Contoh: ${ex}`); return u; };
const FITS = ['contain', 'cover', 'fill'];

// ---------- Stiker dari gambar ----------
export const stickerStiker = wrap(async (req, res) => {
    const u = imageUrl(req, 'https://github.com/github.png');
    const fit = (FITS.includes(q(req, 'fit')) ? q(req, 'fit') : 'contain') as any;
    let buf: Buffer;
    try { buf = await toSticker(await getBuffer(u), fit); } catch (e: any) { if (e.code) throw e; throw bad('Gagal memproses gambar. Pastikan url berupa gambar (jpg/png/webp/gif)'); }
    return send(req, res, buf);
});

// ---------- Ganti watermark (pack/author) ----------
export const stickerWm = wrap(async (req, res) => {
    const u = imageUrl(req, 'https://github.com/github.png');
    if (!q(req, 'pack', 'packname') && !q(req, 'author')) throw bad("Isi parameter 'pack' dan/atau 'author'. Contoh: pack=AyakaSync&author=Bot");
    let buf: Buffer;
    try { buf = await toSticker(await getBuffer(u)); } catch (e: any) { if (e.code) throw e; throw bad('Gagal memproses gambar/stiker dari url'); }
    return send(req, res, buf);
});

// ---------- Brat stiker ----------
export const stickerBrat = wrap(async (req, res) => {
    const text = q(req, 'text');
    if (!text) throw bad("Parameter 'text' wajib diisi. Contoh: halo dunia");
    if (text.length > 250) throw bad('Teks terlalu panjang (maksimal 250 karakter)');
    return send(req, res, await toSticker(await bratPng(text), 'fill'));
});

// ---------- Brat video (stiker animasi kata per kata) ----------
export const stickerBratvid = wrap(async (req, res) => {
    const text = q(req, 'text');
    if (!text) throw bad("Parameter 'text' wajib diisi. Contoh: halo dunia");
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length > 12 || text.length > 120) throw bad('Teks terlalu panjang (maksimal 12 kata / 120 karakter)');
    const frames: Buffer[] = [];
    for (let i = 1; i <= words.length; i++) {
        const png = await bratPng(words.slice(0, i).join(' '), false);
        frames.push(await sharp(png).resize(512, 512, { fit: 'fill' }).png().toBuffer());
    }
    const delay = frames.map((_, i) => (i === frames.length - 1 ? 1500 : 500));
    const webp = await sharp(frames, { join: { animated: true } }).webp({ quality: 70, loop: 0, delay }).toBuffer();
    return send(req, res, webp);
});
