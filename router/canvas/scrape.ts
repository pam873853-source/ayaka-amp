/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint canvas (pindahan plugin canvas) — semua respon gambar diberi header X-Creator: AyakaSync
 */
import axios from 'axios';
import FormData from 'form-data';
import { q, rand, pick, wrap, bad, sendImage, getBuffer, svgToPng, esc, wrapLines, UA, Handler } from '../_ayaka';

const need = (v: string, name: string, ex: string) => { if (!v) throw bad(`Parameter '${name}' wajib diisi. Contoh: ${ex}`); return v; };
const needUrl = (req: any) => {
    const u = q(req, 'url', 'image', 'img');
    if (!u) throw bad("Parameter 'url' (link gambar) wajib diisi. Contoh: ?url=https://files.catbox.moe/nwvkbt.png");
    if (!/^https?:\/\//i.test(u)) throw bad("Parameter 'url' harus diawali http:// atau https://");
    return u;
};
const E = encodeURIComponent;

const isImage = (b: Buffer) => b.length > 12 && (b[0] === 0x89 && b[1] === 0x50 || b[0] === 0xff && b[1] === 0xd8 || b.slice(0, 4).toString() === 'GIF8' || b.slice(0, 4).toString() === 'RIFF');

// Ambil gambar dari API sumber; kalau > 4MB dikompres ke JPEG (batas respon serverless 4.5MB)
async function fetchImage(url: string, opt: { method?: 'GET' | 'POST'; data?: any; headers?: Record<string, string>; timeout?: number } = {}) {
    const r = await axios.request({
        url, method: opt.method || 'GET', data: opt.data, responseType: 'arraybuffer', timeout: opt.timeout || 55000, validateStatus: () => true,
        headers: { 'User-Agent': UA, Accept: 'image/*,*/*', ...(opt.headers || {}) }
    });
    const buf = Buffer.from(r.data);
    if (r.status >= 400 || !isImage(buf)) {
        let msg = '';
        try { const j = JSON.parse(buf.toString()); msg = j.message || j.error || j.msg || ''; } catch (e) { /* bukan json */ }
        const e: any = new Error('Server pembuat gambar sedang gagal' + (msg ? `: ${msg}` : '') + ' (HTTP ' + r.status + ')');
        e.response = { status: 502 };
        throw e;
    }
    return buf;
}
async function shrink(buf: Buffer) {
    if (buf.length <= 4 * 1024 * 1024) return { buf, type: buf[0] === 0xff ? 'image/jpeg' : 'image/png' };
    const sharp = (await import('sharp')).default;
    let out = await sharp(buf).jpeg({ quality: 88 }).toBuffer();
    if (out.length > 4 * 1024 * 1024) out = await sharp(buf).resize({ width: 1600, withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
    return { buf: out, type: 'image/jpeg' };
}
const image = (build: (req: any) => Promise<Buffer>): Handler => wrap(async (req, res) => {
    const { buf, type } = await shrink(await build(req));
    return sendImage(res, buf, type);
});

const NEX = 'https://api.nexray.eu.cc';
const IZUKA = 'https://my.izuka-api.xyz/api/canvas';
const timeWITA = () => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).replace('.', ':');

// ---------- endpoint yang memakai API gambar ----------
export const canvasBalogo = image(async req => {
    let a = q(req, 'text1', 'textL', 'left'), b = q(req, 'text2', 'textR', 'right');
    if (!a || !b) { const p = q(req, 'text').split(/[&,|]/).map(s => s.trim()).filter(Boolean); a = a || p[0]; b = b || p[1]; }
    if (!a || !b) throw bad("Parameter 'text1' dan 'text2' wajib diisi. Contoh: ?text1=Blue&text2=Archive");
    return fetchImage(`${NEX}/maker/balogo?text=${E(a)} ${E(b)}`);
});
// izuka-api sering mati (HTTP 530) -> cadangan ke nexray iqc v1
export const canvasIqc = image(async req => {
    const text = need(q(req, 'text'), 'text', 'halo semua');
    try { return await fetchImage(`${IZUKA}/iqc?text=${E(text)}`, { timeout: 12000 }); }
    catch (e) { return fetchImage(`${NEX}/maker/v1/iqc?text=${E(text)}&provider=${E(pick(['INDOSAT', 'TELKOMSEL', 'XL', 'TRI', 'WIFI']))}&jam=${E(timeWITA())}&baterai=${rand(20, 100)}`); }
});
export const canvasIqc2 = image(async req => {
    const text = need(q(req, 'text'), 'text', 'halo semua');
    const provider = q(req, 'provider') || pick(['INDOSAT', 'TELKOMSEL', 'XL', 'TRI', 'SMARTFREN', 'WIFI']);
    const jam = q(req, 'jam') || timeWITA();
    const baterai = q(req, 'baterai') || String(rand(10, 100));
    return fetchImage(`${NEX}/maker/v1/iqc?text=${E(text)}&provider=${E(provider)}&jam=${E(jam)}&baterai=${E(baterai)}`);
});
export const canvasFakedana = image(async req => {
    const nominal = need(q(req, 'nominal', 'text').replace(/\D/g, ''), 'nominal', '500000');
    return fetchImage(`${NEX}/maker/fakedana?nominal=${nominal}`);
});
export const canvasFakebankjago = image(async req => {
    const nama = need(q(req, 'nama', 'name'), 'nama', 'Furina');
    const saldo = need(q(req, 'saldo').replace(/\D/g, ''), 'saldo', '4342342');
    return fetchImage(`${NEX}/maker/fakebank-jago?nama=${E(nama)}&saldo=${E(saldo)}`);
});
const dataUri = async (buf: Buffer, size: number, round = false) => {
    const sharp = (await import('sharp')).default;
    let img = sharp(buf).rotate().resize(size, size, { fit: 'cover' });
    if (round) img = img.composite([{ input: Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/></svg>`), blend: 'dest-in' }]);
    return 'data:image/png;base64,' + (await img.png().toBuffer()).toString('base64');
};
// Kartu "Now Playing" Apple Music (render sendiri bila izuka-api mati)
async function renderAppleMusic(title: string, artist: string, coverBuf: Buffer) {
    const sharp = (await import('sharp')).default;
    const W = 1080, H = 1350;
    const bg = 'data:image/jpeg;base64,' + (await sharp(coverBuf).rotate().resize(W, H, { fit: 'cover' }).blur(60).modulate({ brightness: 0.55 }).jpeg({ quality: 80 }).toBuffer()).toString('base64');
    const cover = await dataUri(coverBuf, 820);
    const t = wrapLines(title, 26, 2), a = wrapLines(artist, 34, 1);
    const pos = rand(25, 75) / 100, total = rand(150, 260), cur = Math.round(total * pos);
    const mmss = (x: number) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}">
<image href="${bg}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>
<rect width="100%" height="100%" fill="#000" opacity="0.15"/>
<defs><clipPath id="c"><rect x="130" y="110" width="820" height="820" rx="36"/></clipPath></defs>
<rect x="138" y="124" width="820" height="820" rx="36" fill="#000" opacity="0.35"/>
<image href="${cover}" x="130" y="110" width="820" height="820" clip-path="url(#c)"/>
${t.map((l, i) => `<text x="130" y="${1015 + i * 52}" font-size="46" font-weight="700" fill="#fff">${esc(l)}</text>`).join('')}
<text x="130" y="${1015 + t.length * 52 + 4}" font-size="38" fill="#ffffff" opacity="0.7">${esc(a[0] || '')}</text>
<circle cx="920" cy="1005" r="30" fill="#fff" opacity="0.18"/><text x="920" y="1016" font-size="32" font-weight="700" text-anchor="middle" fill="#fff">•••</text>
<rect x="130" y="1150" width="820" height="10" rx="5" fill="#fff" opacity="0.3"/>
<rect x="130" y="1150" width="${Math.round(820 * pos)}" height="10" rx="5" fill="#fff" opacity="0.9"/>
<text x="130" y="1198" font-size="26" fill="#fff" opacity="0.6">${mmss(cur)}</text>
<text x="950" y="1198" font-size="26" text-anchor="end" fill="#fff" opacity="0.6">-${mmss(total - cur)}</text>
<g fill="#fff"><path d="M280 1265 l50 -30 v60 z M330 1265 l50 -30 v60 z"/><rect x="505" y="1225" width="22" height="80" rx="6"/><rect x="553" y="1225" width="22" height="80" rx="6"/><path d="M750 1265 l-50 -30 v60 z M800 1265 l-50 -30 v60 z"/></g>
</svg>`;
    return svgToPng(svg);
}
export const canvasApplemusic = image(async req => {
    const title = need(q(req, 'title', 'judul'), 'title', 'Glimpse of Us');
    const artist = need(q(req, 'artist', 'artis'), 'artist', 'Joji');
    const cover = needUrl(req);
    try { return await fetchImage(`${IZUKA}/apple-music?title=${E(title)}&artist=${E(artist)}&coverUrl=${E(cover)}`, { timeout: 12000 }); }
    catch (e) { return renderAppleMusic(title, artist, await getBuffer(cover)); }
});
// Bubble chat TikTok (render sendiri bila izuka-api mati)
async function renderTiktokChat(username: string, text: string, avatarBuf: Buffer) {
    const av = await dataUri(avatarBuf, 96, true);
    const lines = wrapLines(text, 30, 12);
    const longest = Math.max(...lines.map(l => l.length), username.length * 0.85);
    const bw = Math.min(760, Math.max(220, Math.round(longest * 21) + 56));
    const bh = 40 + lines.length * 44 + 22;
    const W = 1000, H = 150 + bh + 60;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<rect width="100%" height="100%" fill="#121212"/>
<image href="${av}" x="40" y="60" width="96" height="96"/>
<text x="170" y="88" font-size="30" font-weight="700" fill="#a8a8a8">${esc(username)}</text>
<rect x="160" y="110" width="${bw}" height="${bh}" rx="34" fill="#2b2b2b"/>
${lines.map((l, i) => `<text x="190" y="${168 + i * 44}" font-size="36" fill="#ffffff">${esc(l)}</text>`).join('')}
<text x="${W - 40}" y="${H - 22}" font-size="20" text-anchor="end" fill="#555">${timeWITA()}</text>
</svg>`;
    return svgToPng(svg);
}
export const canvasTiktokchat = image(async req => {
    const username = need(q(req, 'username', 'nama'), 'username', 'Zann');
    const text = need(q(req, 'text', 'pesan'), 'text', 'Halo, hari ini cerah ya!');
    const avatar = await getBuffer(needUrl(req));
    try {
        const fd = new FormData();
        fd.append('username', username);
        fd.append('text', text);
        fd.append('avatar', avatar, { filename: 'avatar.jpg', contentType: 'image/jpeg' });
        return await fetchImage(`${IZUKA}/tiktok-chat`, { method: 'POST', data: fd, headers: fd.getHeaders(), timeout: 12000 });
    } catch (e) { return renderTiktokChat(username, text, avatar); }
});
export const canvasFakeml = image(async req => {
    const nama = need(q(req, 'nama', 'nickname', 'name'), 'nama', 'Misaki');
    return fetchImage(`${NEX}/maker/fakelobyml?avatar=${E(needUrl(req))}&nickname=${E(nama)}`);
});
export const canvasGura = image(async req => fetchImage(`${NEX}/canvas/gura?url=${E(needUrl(req))}`));

// ---------- render sendiri ----------
export const canvasTopixel = image(async req => {
    const lv = (q(req, 'level') || 'medium').toLowerCase();
    const block = ({ low: 8, rendah: 8, medium: 16, sedang: 16, high: 32, tinggi: 32, ultra: 48 } as Record<string, number>)[lv] || Math.min(64, Math.max(4, parseInt(lv) || 16));
    const sharp = (await import('sharp')).default;
    const src = sharp(await getBuffer(needUrl(req))).rotate();
    const meta = await src.metadata();
    const w = Math.min(meta.width || 512, 1200), h = Math.round((meta.height || 512) * w / (meta.width || 512));
    const small = await sharp(await src.resize(w, h).toBuffer()).resize(Math.max(1, Math.round(w / block)), Math.max(1, Math.round(h / block)), { kernel: 'nearest' }).toBuffer();
    return sharp(small).resize(w, h, { kernel: 'nearest' }).png().toBuffer();
});

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
export const canvasKalender = image(async req => {
    const now = new Date(Date.now() + 8 * 3600e3);
    const bIn = q(req, 'bulan', 'month').toLowerCase();
    let m = now.getUTCMonth();
    if (bIn) { const i = BULAN.findIndex(b => b.toLowerCase().startsWith(bIn.slice(0, 3))); m = i >= 0 ? i : Math.min(11, Math.max(0, (parseInt(bIn) || m + 1) - 1)); }
    const y = parseInt(q(req, 'tahun', 'year')) || now.getUTCFullYear();
    const first = new Date(Date.UTC(y, m, 1)).getUTCDay();
    const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const today = now.getUTCFullYear() === y && now.getUTCMonth() === m ? now.getUTCDate() : -1;
    const W = 1000, cell = 130, top = 250;
    let cells = '';
    HARI.forEach((d, i) => { cells += `<text x="${45 + i * cell + cell / 2}" y="${top - 25}" font-size="30" font-weight="700" text-anchor="middle" fill="${i === 0 ? '#ff6b81' : '#9aa4c7'}">${d}</text>`; });
    for (let d = 1; d <= days; d++) {
        const idx = first + d - 1, cx = 45 + (idx % 7) * cell, cy = top + Math.floor(idx / 7) * 110;
        const isT = d === today;
        cells += `<rect x="${cx + 10}" y="${cy}" width="${cell - 20}" height="90" rx="18" fill="${isT ? '#7c5cff' : '#1c2140'}"/>` +
            `<text x="${cx + cell / 2}" y="${cy + 58}" font-size="36" font-weight="700" text-anchor="middle" fill="${isT ? '#fff' : idx % 7 === 0 ? '#ff6b81' : '#e8ecff'}">${d}</text>`;
    }
    const rows = Math.ceil((first + days) / 7), H = top + rows * 110 + 90;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f1226"/><stop offset="1" stop-color="#1a1440"/></linearGradient></defs>` +
        `<rect width="100%" height="100%" fill="url(#g)"/><text x="${W / 2}" y="110" font-size="64" font-weight="700" text-anchor="middle" fill="#fff">${esc(BULAN[m])} ${y}</text>` +
        `<text x="${W / 2}" y="160" font-size="26" text-anchor="middle" fill="#9aa4c7">Kalender • AyakaSync</text>${cells}` +
        `<text x="${W / 2}" y="${H - 35}" font-size="22" text-anchor="middle" fill="#6b7399">ayakasync.biz.id</text></svg>`;
    return svgToPng(svg);
});

export const canvasRoutes: Record<string, Handler> = {
    balogo: canvasBalogo,
    iqc: canvasIqc,
    iqc2: canvasIqc2,
    fakedana: canvasFakedana,
    fakebankjago: canvasFakebankjago,
    applemusic: canvasApplemusic,
    tiktokchat: canvasTiktokchat,
    fakeml: canvasFakeml,
    gura: canvasGura,
    topixel: canvasTopixel,
    kalender: canvasKalender
};
