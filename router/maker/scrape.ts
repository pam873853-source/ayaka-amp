/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint maker pindahan dari github.com/pam873853-source/Scrape (scrape/maker)
 * Versi bot memakai FFmpeg / API pihak ketiga; di sini semua gambar dirender langsung di server Ayaka (resvg + sharp).
 * Respon berupa gambar PNG (header X-Creator: AyakaSync)
 */
import axios from 'axios';
import FormData from 'form-data';
import { Request, Response } from '../_types';
import { q, wrap, bad, esc, svgToPng, sendImage, getBuffer, toDataUri, wrapLines, timeWIB, UA, Handler } from '../_ayaka';

const F = `font-family="Noto Sans"`;
const imgParam = (req: Request) => q(req, 'image', 'url', 'avatar', 'pp');
const need = (v: string, name: string, ex: string) => { if (!v) throw bad(`Parameter '${name}' wajib diisi. Contoh: ${ex}`); return v; };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n) + '...' : s);
const png = (fn: (req: Request) => Promise<Buffer>): Handler => wrap(async (req: Request, res: Response) => sendImage(res, await fn(req)));

// ---------- Brat (foto) ----------
export async function bratPng(text: string, remote = true): Promise<Buffer> {
    if (remote) try {
        const r = await axios.get(`https://aqul-brat.hf.space/api/brat?text=${encodeURIComponent(text)}`, { responseType: 'arraybuffer', timeout: 20000, headers: { 'User-Agent': UA } });
        if (/image/i.test(String(r.headers['content-type'])) && r.data.byteLength > 1000) return Buffer.from(r.data);
    } catch (e) { /* fallback render lokal */ }
    const lines = wrapLines(text || ' ', 14, 8);
    const size = lines.length > 5 ? 52 : lines.length > 3 ? 64 : 78;
    const svg = `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="512" fill="#ffffff"/>
        ${lines.map((l, i) => `<text x="28" y="${40 + size + i * size * 1.15}" ${F} font-size="${size}" fill="#000">${esc(l)}</text>`).join('')}</svg>`;
    return svgToPng(svg);
}

export const makerBratfoto = png(async (req) => {
    const text = need(q(req, 'text'), 'text', 'halo dunia');
    if (text.length > 250) throw bad('Teks terlalu panjang (maksimal 250 karakter)');
    return bratPng(text);
});

// ---------- Fake GitHub ----------
export const makerFakegithub = png(async (req) => {
    const username = need(q(req, 'username'), 'username', 'ayakasync');
    const name = q(req, 'name') || username;
    const repos = q(req, 'repos') || '0';
    const followers = q(req, 'followers') || '0';
    const bio = q(req, 'bio') || 'Passionate Developer & Creator. Building things for the web.';
    const av = imgParam(req);
    const avatar = av ? `<image href="${await toDataUri(await getBuffer(av), 160)}" x="40" y="40" width="80" height="80" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>`
        : `<text x="80" y="95" ${F} font-size="40" fill="#ffffff" text-anchor="middle" font-weight="bold">${esc(username.charAt(0).toUpperCase())}</text>`;
    const svg = `<svg width="600" height="320" xmlns="http://www.w3.org/2000/svg">
        <defs><clipPath id="av"><circle cx="80" cy="80" r="40"/></clipPath></defs>
        <rect width="100%" height="100%" fill="#0d1117"/>
        <rect x="20" y="20" width="560" height="280" rx="10" fill="#161b22" stroke="#30363d" stroke-width="1"/>
        <circle cx="80" cy="80" r="40" fill="#1f2937" stroke="#30363d" stroke-width="2"/>${avatar}
        <text x="140" y="70" ${F} font-size="24" fill="#ffffff" font-weight="bold">${esc(cut(name, 30))}</text>
        <text x="140" y="95" ${F} font-size="18" fill="#8b949e">@${esc(cut(username, 30))}</text>
        <text x="140" y="130" ${F} font-size="14" fill="#c9d1d9">${esc(cut(bio, 60))}</text>
        <text x="140" y="170" ${F} font-size="14" fill="#c9d1d9"><tspan fill="#ffffff" font-weight="bold">${esc(repos)}</tspan> Repositories</text>
        <text x="300" y="170" ${F} font-size="14" fill="#c9d1d9"><tspan fill="#ffffff" font-weight="bold">${esc(followers)}</tspan> Followers</text>
        <line x1="20" y1="200" x2="580" y2="200" stroke="#30363d" stroke-width="1"/>
        <rect x="40" y="220" width="240" height="60" rx="6" fill="#0d1117" stroke="#30363d" stroke-width="1"/>
        <text x="55" y="245" ${F} font-size="14" fill="#58a6ff" font-weight="bold">awesome-project</text>
        <text x="55" y="265" ${F} font-size="12" fill="#8b949e">A really cool open source project.</text>
        <rect x="320" y="220" width="240" height="60" rx="6" fill="#0d1117" stroke="#30363d" stroke-width="1"/>
        <text x="335" y="245" ${F} font-size="14" fill="#58a6ff" font-weight="bold">fast-scripts</text>
        <text x="335" y="265" ${F} font-size="12" fill="#8b949e">Lightning fast automation scripts.</text>
    </svg>`;
    return svgToPng(svg);
});

// ---------- Fake Notifikasi ----------
const ICONS: Record<string, [string, string]> = {
    wa: ['WhatsApp', `<rect width="24" height="24" rx="5.5" fill="#25D366"/><path d="M12 2C6.48 2 2 6.48 2 12c0 1.76.46 3.42 1.27 4.85L2 22l5.15-1.27C8.58 21.54 10.24 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2zm0 18c-1.54 0-2.98-.43-4.23-1.18l-.3-.18-3.12.77.77-3.12-.18-.3C4.43 14.98 4 13.54 4 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8z" fill="#fff"/>`],
    ig: ['Instagram', `<rect width="24" height="24" rx="5.5" fill="#E1306C"/><rect x="4" y="4" width="16" height="16" rx="4.5" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="3.5" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="17" cy="7" r="1.2" fill="#fff"/>`],
    tg: ['Telegram', `<rect width="24" height="24" rx="5.5" fill="#0088cc"/><path d="M18.5 5.5L4.5 11c-.8.3-.8.9-.1 1.1l3.4 1.1 1.3 4c.1.4.3.4.6.2l1.9-1.4 3.8 2.8c.7.4 1.2.2 1.4-.6l2.5-11.9c.2-.9-.3-1.3-1.3-.8z" fill="#fff"/>`]
};
export const makerFakenotif = png(async (req) => {
    const app = (q(req, 'app') || 'wa').toLowerCase();
    const sender = need(q(req, 'sender', 'name'), 'sender', 'Ayaka');
    const message = need(q(req, 'message', 'text'), 'message', 'Halo, lagi dimana?');
    const key = app === 'whatsapp' ? 'wa' : app === 'instagram' ? 'ig' : app === 'telegram' ? 'tg' : app;
    const [label, icon] = ICONS[key] || [cut(q(req, 'app'), 20), `<rect width="24" height="24" rx="5.5" fill="#555555"/><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="12" r="3" fill="#fff"/>`];
    const time = q(req, 'time') || timeWIB();
    const svg = `<svg width="600" height="300" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#000000"/><circle cx="300" cy="150" r="300" fill="#1c1c1e" opacity="0.5"/>
        <rect x="25" y="100" width="550" height="86" rx="22" fill="#1c1c1e" stroke="#2c2c2e" stroke-width="1"/>
        <svg x="40" y="122" width="42" height="42" viewBox="0 0 24 24">${icon}</svg>
        <text x="98" y="132" ${F} font-size="13" fill="#8e8e93" font-weight="bold">${esc(label)}</text>
        <text x="555" y="132" ${F} font-size="13" fill="#8e8e93" text-anchor="end">${esc(time)}</text>
        <text x="98" y="153" ${F} font-size="15" fill="#ffffff" font-weight="bold">${esc(cut(sender, 40))}</text>
        <text x="98" y="173" ${F} font-size="15" fill="#ffffff">${esc(cut(message, 50))}</text>
    </svg>`;
    return svgToPng(svg);
});

// ---------- Fake Call iOS ----------
const CALL_TEMPLATE = 'https://raw.githubusercontent.com/ryyntwx/allimagerin/refs/heads/main/353dc125-a39c-4d27-9ba5-9ec7dfa6624a.png';
export const makerFakecall = png(async (req) => {
    const name = need(q(req, 'name', 'nama'), 'name', 'my heart');
    const duration = q(req, 'duration', 'durasi') || '01:00:39';
    const image = need(imgParam(req), 'image', 'https://example.com/foto.jpg');
    const sharp = (await import('sharp')).default;
    const tpl = await getBuffer(CALL_TEMPLATE);
    const meta = await sharp(tpl).metadata();
    const W = meta.width || 1080, H = meta.height || 1920;
    const user = await toDataUri(await getBuffer(image), 400);
    const ppX = W / 2, ppY = H * 0.5, ppR = W * 0.22;
    const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
        <defs><clipPath id="pp"><circle cx="${ppX}" cy="${ppY}" r="${ppR}"/></clipPath></defs>
        <image href="data:image/png;base64,${tpl.toString('base64')}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>
        <image href="${user}" x="${ppX - ppR}" y="${ppY - ppR}" width="${ppR * 2}" height="${ppR * 2}" clip-path="url(#pp)" preserveAspectRatio="xMidYMid slice"/>
        <text x="${W / 2}" y="${Math.round(H * 0.075 + H * 0.042)}" ${F} font-size="${Math.round(H * 0.042)}" fill="#FFFFFF" text-anchor="middle" font-weight="bold">${esc(cut(name, 30))}</text>
        <text x="${W / 2}" y="${Math.round(H * 0.135 + H * 0.033)}" ${F} font-size="${Math.round(H * 0.033)}" fill="#C5C5C5" text-anchor="middle">${esc(cut(duration, 20))}</text>
    </svg>`;
    return svgToPng(svg);
});

// ---------- Apple Music Canvas ----------
export const makerApplemusic = png(async (req) => {
    const title = need(q(req, 'title', 'judul'), 'title', 'Glimpse of Us');
    const artist = need(q(req, 'artist', 'artis'), 'artist', 'Joji');
    const image = need(imgParam(req), 'image', 'https://example.com/cover.jpg');
    const cover = await toDataUri(await getBuffer(image), 720);
    const t = cut(title, 30), a = cut(artist, 30);
    const ts = t.length > 26 ? 24 : t.length > 20 ? 28 : 34;
    const svg = `<svg width="720" height="1280" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="bg" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#1c1c1e" stop-opacity="0.3"/><stop offset="40%" stop-color="#0a0a0a" stop-opacity="0.85"/><stop offset="100%" stop-color="#000000" stop-opacity="1"/></linearGradient>
        <clipPath id="cv"><rect x="120" y="160" width="480" height="480" rx="18"/></clipPath></defs>
        <rect width="720" height="1280" fill="#000"/>
        <image href="${cover}" x="0" y="0" width="720" height="720" preserveAspectRatio="xMidYMid slice" opacity="0.45"/>
        <rect width="720" height="1280" fill="url(#bg)"/>
        <text x="360" y="80" ${F} font-size="13" fill="#FFFFFF" text-anchor="middle" font-weight="bold" opacity="0.6" letter-spacing="4">NOW PLAYING</text>
        <rect x="125" y="165" width="480" height="480" rx="18" fill="#000" opacity="0.5"/>
        <image href="${cover}" x="120" y="160" width="480" height="480" preserveAspectRatio="xMidYMid slice" clip-path="url(#cv)"/>
        <text x="360" y="760" ${F} font-size="${ts}" fill="#FFFFFF" text-anchor="middle" font-weight="bold">${esc(t)}</text>
        <text x="360" y="805" ${F} font-size="22" fill="#FF2D55" text-anchor="middle">${esc(a)}</text>
        <rect x="60" y="870" width="600" height="5" rx="2.5" fill="#333"/><rect x="60" y="870" width="180" height="5" rx="2.5" fill="#FFF"/><circle cx="240" cy="872.5" r="7" fill="#FFF"/>
        <text x="60" y="898" ${F} font-size="13" fill="#888">1:24</text><text x="660" y="898" ${F} font-size="13" fill="#888" text-anchor="end">-2:35</text>
        <g transform="translate(360, 990)">
            <g transform="translate(-240,0)"><path d="M -15 -6 L -6 -6 L 6 6 L 15 6" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/><path d="M 10 1 L 15 6 L 10 11" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/><path d="M -15 6 L -6 6" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/></g>
            <g transform="translate(-140,0)"><rect x="-13" y="-14" width="4" height="28" rx="2" fill="#FFF"/><path d="M 15 -14 L -9 0 L 15 14 Z" fill="#FFF"/></g>
            <circle r="42" fill="#FFF"/><path d="M -11 -16 L 17 0 L -11 16 Z" fill="#000"/>
            <g transform="translate(140,0)"><rect x="9" y="-14" width="4" height="28" rx="2" fill="#FFF"/><path d="M -15 -14 L 9 0 L -15 14 Z" fill="#FFF"/></g>
            <g transform="translate(240,0)"><path d="M -14 -6 Q -14 -12 -8 -12 L 8 -12" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/><path d="M 5 -17 L 11 -12 L 5 -7" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/><path d="M 14 6 Q 14 12 8 12 L -8 12" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/><path d="M -5 17 L -11 12 L -5 7" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round"/></g>
        </g>
        <rect x="160" y="1128" width="400" height="4" rx="2" fill="#333"/><rect x="160" y="1128" width="280" height="4" rx="2" fill="#FFF"/>
        <path d="M 139 1125 L 139 1135 L 143 1135 L 149 1140 L 149 1120 L 143 1125 Z" fill="#666"/>
        <path d="M 571 1125 L 571 1135 L 575 1135 L 581 1140 L 581 1120 L 575 1125 Z" fill="#FFF"/>
        <text x="360" y="1225" ${F} font-size="11" fill="#666" text-anchor="middle" letter-spacing="3">APPLE MUSIC</text>
    </svg>`;
    return svgToPng(svg);
});

// ---------- Fake TikTok DM ----------
export const makerFaketiktok = png(async (req) => {
    const username = need(q(req, 'username', 'name'), 'username', 'Ayaka');
    const message = need(q(req, 'message', 'text'), 'message', 'Halo semuanya');
    const image = imgParam(req);
    const W = 1080;
    const lines = wrapLines(message, 34, 10);
    const lh = 38 * 1.4, pad = 50;
    const bubbleH = lines.length * lh + pad * 2;
    const H = Math.max(1500, 850 + bubbleH + 420);
    const handle = username.toLowerCase().replace(/[^a-z0-9_.]/g, '') || 'user';
    const avatar = image ? `<image href="${await toDataUri(await getBuffer(image), 260)}" x="110" y="230" width="260" height="260" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>`
        : `<circle cx="240" cy="360" r="130" fill="#FE2C55"/><text x="240" y="395" ${F} font-size="100" fill="#fff" text-anchor="middle" font-weight="bold">${esc(username.charAt(0).toUpperCase())}</text>`;
    const st = (x: number, v: string, l: string) => `<text x="${x}" y="340" ${F} font-size="36" font-weight="bold" fill="#000" text-anchor="middle">${esc(v)}</text><text x="${x}" y="380" ${F} font-size="24" fill="#888" text-anchor="middle">${l}</text>`;
    const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
        <defs><clipPath id="av"><circle cx="240" cy="360" r="130"/></clipPath></defs>
        <rect width="${W}" height="${H}" fill="#FFF"/><line x1="0" y1="140" x2="${W}" y2="140" stroke="#EEE" stroke-width="2"/>
        <path d="M 90 70 L 50 100 L 90 130" fill="none" stroke="#000" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="${W - 120}" y="75" width="60" height="45" fill="none" stroke="#000" stroke-width="4"/><circle cx="${W - 90}" cy="97" r="12" fill="none" stroke="#000" stroke-width="4"/>
        ${avatar}
        <text x="240" y="550" ${F} font-size="52" font-weight="bold" fill="#000" text-anchor="middle">${esc(cut(username, 18))}</text>
        <text x="240" y="595" ${F} font-size="26" fill="#888" text-anchor="middle">TikTok Creator</text>
        <text x="240" y="635" ${F} font-size="26" fill="#888" text-anchor="middle">@${esc(cut(handle, 24))}</text>
        ${st(550, q(req, 'followers') || '1.2M', 'Followers')}${st(750, q(req, 'following') || '500K', 'Following')}${st(950, q(req, 'likes') || '5.8M', 'Likes')}
        <line x1="80" y1="720" x2="${W - 80}" y2="720" stroke="#EEE" stroke-width="2"/>
        <text x="${W / 2}" y="790" ${F} font-size="28" fill="#888" text-anchor="middle">Pesan</text>
        <rect x="180" y="850" width="850" height="${bubbleH}" rx="40" fill="#F1F1F1"/>
        ${lines.map((l, i) => `<text x="${180 + pad}" y="${850 + pad + 38 + i * lh}" ${F} font-size="38" fill="#000">${esc(l)}</text>`).join('')}
        <text x="180" y="${850 + bubbleH + 60}" ${F} font-size="24" fill="#888">${esc(q(req, 'time') || timeWIB())}</text>
        <rect x="60" y="${H - 200}" width="${W - 120}" height="100" rx="50" fill="#F1F1F1"/>
        <text x="120" y="${H - 138}" ${F} font-size="32" fill="#888">Kirim pesan...</text>
        <circle cx="${W - 130}" cy="${H - 150}" r="40" fill="#FE2C55"/><path d="M ${W - 145} ${H - 165} L ${W - 105} ${H - 150} L ${W - 145} ${H - 135} Z" fill="#FFF"/>
    </svg>`;
    return svgToPng(svg);
});

// ---------- Fake Instagram Profile ----------
const DEFAULT_AVATAR = 'https://raw.githubusercontent.com/Ditzzx-vibecoder/Assets/main/avatar_contact.png';
export const makerIgprofile = png(async (req) => {
    const username = need(q(req, 'username'), 'username', 'ayakasync');
    const bio = q(req, 'bio') || '';
    const name = q(req, 'name') || username;
    const posts = q(req, 'posts', 'postingan') || '0', followers = q(req, 'followers', 'pengikut') || '0', following = q(req, 'following', 'mengikuti') || '0';
    let av: string;
    try { av = await toDataUri(await getBuffer(imgParam(req) || DEFAULT_AVATAR), 300); } catch { av = ''; }
    const bioLines = wrapLines(bio, 48, 4);
    const W = 1080, H = 760 + bioLines.length * 44;
    const st = (x: number, v: string, l: string) => `<text x="${x}" y="300" ${F} font-size="44" font-weight="bold" fill="#fff" text-anchor="middle">${esc(cut(v, 8))}</text><text x="${x}" y="350" ${F} font-size="30" fill="#fff" text-anchor="middle">${l}</text>`;
    const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
        <defs><clipPath id="av"><circle cx="180" cy="300" r="130"/></clipPath>
        <linearGradient id="ring" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#feda75"/><stop offset="0.35" stop-color="#fa7e1e"/><stop offset="0.6" stop-color="#d62976"/><stop offset="0.8" stop-color="#962fbf"/><stop offset="1" stop-color="#4f5bd5"/></linearGradient></defs>
        <rect width="${W}" height="${H}" fill="#000"/>
        <text x="60" y="110" ${F} font-size="52" font-weight="bold" fill="#fff">${esc(cut(username, 24))}</text>
        <path d="M ${W - 150} 80 h 50 M ${W - 125} 55 v 50" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        <path d="M ${W - 80} 62 h 40 M ${W - 80} 80 h 40 M ${W - 80} 98 h 40" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        <circle cx="180" cy="300" r="142" fill="none" stroke="url(#ring)" stroke-width="10"/>
        ${av ? `<image href="${av}" x="50" y="170" width="260" height="260" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>` : `<circle cx="180" cy="300" r="130" fill="#333"/>`}
        ${st(480, posts, 'postingan')}${st(720, followers, 'pengikut')}${st(950, following, 'mengikuti')}
        <text x="60" y="500" ${F} font-size="34" font-weight="bold" fill="#fff">${esc(cut(name, 40))}</text>
        ${bioLines.map((l, i) => `<text x="60" y="${552 + i * 44}" ${F} font-size="32" fill="#fff">${esc(l)}</text>`).join('')}
        <rect x="60" y="${H - 170}" width="470" height="80" rx="16" fill="#363636"/><text x="295" y="${H - 118}" ${F} font-size="30" font-weight="bold" fill="#fff" text-anchor="middle">Edit profil</text>
        <rect x="550" y="${H - 170}" width="470" height="80" rx="16" fill="#363636"/><text x="785" y="${H - 118}" ${F} font-size="30" font-weight="bold" fill="#fff" text-anchor="middle">Bagikan profil</text>
    </svg>`;
    return svgToPng(svg);
});

// ---------- iPhone Quoted Chat (IQC) ----------
export const makerIqc = png(async (req) => {
    const text = need(q(req, 'text'), 'text', 'Halo dunia');
    const theme = (q(req, 'theme') || 'dark').toLowerCase() === 'light' ? 'light' : 'dark';
    const time = q(req, 'time') || timeWIB();
    const name = q(req, 'name') || '';
    const dark = theme === 'dark';
    const c = dark ? { bg: '#000000', bubble: '#262628', text: '#FFFFFF', sub: '#8E8E93', bar: '#1C1C1E' } : { bg: '#FFFFFF', bubble: '#E9E9EB', text: '#000000', sub: '#8E8E93', bar: '#F6F6F6' };
    let av = '';
    const img = imgParam(req);
    if (img) { try { av = await toDataUri(await getBuffer(img), 120); } catch { av = ''; } }
    const lines = wrapLines(text, 30, 14);
    const lh = 52, pad = 30;
    const longest = Math.max(...lines.map((l) => l.length));
    const bw = Math.min(800, Math.max(200, longest * 25 + pad * 2 + 90));
    const bh = lines.length * lh + pad * 2 - 6;
    const W = 1080, H = Math.max(900, 420 + bh + 320);
    const bx = 150, by = 360;
    const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
        <defs><clipPath id="av"><circle cx="85" cy="${by + bh - 40}" r="40"/></clipPath><clipPath id="hd"><circle cx="${W / 2}" cy="185" r="45"/></clipPath></defs>
        <rect width="${W}" height="${H}" fill="${c.bg}"/>
        <text x="90" y="80" ${F} font-size="40" font-weight="bold" fill="${c.text}">${esc(time)}</text>
        <rect x="${W - 200}" y="52" width="70" height="34" rx="9" fill="none" stroke="${c.text}" stroke-width="3" opacity="0.6"/><rect x="${W - 195}" y="57" width="52" height="24" rx="5" fill="${c.text}"/>
        <rect x="0" y="120" width="${W}" height="170" fill="${c.bar}"/>
        <path d="M 60 170 L 35 200 L 60 230" fill="none" stroke="#0A84FF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${W / 2}" cy="185" r="45" fill="#8E8E93"/>
        ${av ? `<image href="${av}" x="${W / 2 - 45}" y="140" width="90" height="90" clip-path="url(#hd)" preserveAspectRatio="xMidYMid slice"/>` : ''}
        <text x="${W / 2}" y="270" ${F} font-size="26" fill="${c.text}" text-anchor="middle">${esc(cut(name || 'iMessage', 30))}</text>
        ${av ? `<image href="${av}" x="45" y="${by + bh - 80}" width="80" height="80" clip-path="url(#av)" preserveAspectRatio="xMidYMid slice"/>` : `<circle cx="85" cy="${by + bh - 40}" r="40" fill="#8E8E93"/>`}
        <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="44" fill="${c.bubble}"/>
        ${lines.map((l, i) => `<text x="${bx + pad + 6}" y="${by + pad + 40 + i * lh}" ${F} font-size="42" fill="${c.text}">${esc(l)}</text>`).join('')}
        <text x="${bx + bw - 24}" y="${by + bh + 40}" ${F} font-size="26" fill="${c.sub}" text-anchor="end">${esc(time)}</text>
        <rect x="40" y="${H - 150}" width="${W - 80}" height="90" rx="45" fill="none" stroke="${c.sub}" stroke-width="3"/>
        <text x="90" y="${H - 93}" ${F} font-size="34" fill="${c.sub}">iMessage</text>
    </svg>`;
    return svgToPng(svg);
});

// ---------- Meledak (hapus background + ledakan) ----------
const BOOM_BG = 'https://raw.githubusercontent.com/himanackerman/Image/refs/heads/main/anu/10a1fe0d21270e01da6efa113c26203b.jpg';
async function removeBg(buf: Buffer) {
    const form = new FormData();
    form.append('image', buf, { filename: 'image.png', contentType: 'image/png' });
    form.append('format', 'png');
    form.append('model', 'v1');
    const r = await axios.post('https://api2.pixelcut.app/image/matte/v1', form, {
        headers: { ...form.getHeaders(), 'User-Agent': UA, 'x-client-version': 'web:pixa.com:4a5b0af2' },
        responseType: 'arraybuffer', timeout: 25000, maxBodyLength: Infinity
    });
    return Buffer.from(r.data);
}
export const makerMeledak = png(async (req) => {
    const image = need(imgParam(req), 'image', 'https://example.com/foto.jpg');
    const sharp = (await import('sharp')).default;
    const src = await sharp(await getBuffer(image)).rotate().png().toBuffer();
    let fg = src;
    try { fg = await removeBg(src); } catch (e) { /* pakai gambar asli */ }
    const bgBuf = await getBuffer(BOOM_BG);
    const bg = await sharp(bgBuf).metadata();
    const u = await sharp(fg).metadata();
    const bw = bg.width || 1280, bh = bg.height || 720, uw = u.width || 500, uh = u.height || 500;
    let scale = uh > uw ? bh / uh : (bw * 0.75) / uw;
    if (uw * scale > bw * 0.85) scale = (bw * 0.85) / uw;
    if (uh * scale > bh) scale = bh / uh;
    const fw = Math.max(1, Math.round(uw * scale)), fh = Math.max(1, Math.round(uh * scale));
    const fgR = await sharp(fg).resize(fw, fh).png().toBuffer();
    return sharp(bgBuf).composite([{ input: fgR, left: bw - fw, top: bh - fh }]).png().toBuffer();
});
