/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint random pindahan dari Random.zip (folder random)
 * - Semua link gambar/video lewat server Ayaka: <baseUrl>/download/proxy?t=...&apikey=...
 * - Tidak butuh API key pihak ketiga (meme, quotesimage, lahelu diganti sumber bebas / render sendiri)
 */
import axios from 'axios';
import { Request, Response } from '../_types';
import { ok, fail, q, pick, proxy, wrap, bad, Handler, getJson, svgToPng, sendImage, esc, wrapLines, CREATOR } from '../_ayaka';

const BROWSER = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const BOT = 'AyakaSync/1.0 (+https://ayakasync-am.my.id)';
const get = (url: string, ua = BROWSER) => axios.get(url, { timeout: 15000, headers: { 'User-Agent': ua } }).then((r) => r.data);
const nonce = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

// ---------- gambar acak langsung (setiap hit = gambar baru) ----------
const NX = 'https://api.nexray.eu.cc/random';
function directImage(kind: string, title: string, upstream: string): Handler {
    return wrap(async (req: Request, res: Response) => {
        // Uji dulu sumbernya hidup & benar-benar gambar
        const r = await axios.get(upstream, { timeout: 20000, responseType: 'stream', headers: { 'User-Agent': BROWSER } });
        const type = String(r.headers['content-type'] || '');
        r.data.destroy();
        if (!/^image\//i.test(type)) throw new Error(`Gagal mengambil gambar ${kind}`);
        // Tambah penanda unik supaya link tidak ter-cache (sumber memberi gambar acak tiap request)
        const u = `${upstream}${upstream.includes('?') ? '&' : '?'}_=${nonce()}`;
        return ok(res, { type: kind, title, mimetype: type, url: proxy(req, u, undefined, `${kind}.${type.split('/')[1] || 'jpg'}`) });
    });
}
export const randomBarandom = directImage('barandom', 'Random Blue Archive', `${NX}/ba`);
export const randomCecanindo = directImage('cecanindo', 'Random Cecan Indonesia', `${NX}/cecan/indonesia`);
export const randomCecanchina = directImage('cecanchina', 'Random Cecan China', `${NX}/cecan/china`);
export const randomCecanjepang = directImage('cecanjepang', 'Random Cecan Jepang', `${NX}/cecan/japan`);
export const randomCecankorea = directImage('cecankorea', 'Random Cecan Korea', `${NX}/cecan/korea`);
export const randomCecanthai = directImage('cecanthai', 'Random Cecan Thailand', `${NX}/cecan/thailand`);
export const randomCecanvietnam = directImage('cecanvietnam', 'Random Cecan Vietnam', `${NX}/cecan/vietnam`);

// ---------- PP couple ----------
const COUPLE_DB = 'https://raw.githubusercontent.com/KazukoGans/database/main/anime/ppcouple.json';
export const randomPpcouple = wrap(async (req, res) => {
    let pair: { cowo?: string; cewe?: string } = {};
    try {
        const list = await getJson(COUPLE_DB);
        if (Array.isArray(list) && list.length) pair = pick(list);
    } catch (e) { /* coba cadangan */ }
    if (!pair.cowo || !pair.cewe) {
        const d = await get('https://api.deline.web.id/random/ppcouple');
        pair = d?.result || {};
    }
    if (!pair.cowo || !pair.cewe) throw new Error('Gagal mengambil gambar couple');
    return ok(res, { type: 'ppcouple', title: 'Random PP Couple', cowo: proxy(req, pair.cowo, undefined, 'cowo.jpg'), cewe: proxy(req, pair.cewe, undefined, 'cewe.jpg') });
});

// ---------- Lahelu (meme Indonesia, gambar/video) ----------
type LPost = { postId: string; title: string; type: number; isSensitive: boolean; hashtags?: string[]; totalUpvotes?: number; totalComments?: number; content: { type: number; value: string }[] };
async function lahelu(onlyImage: boolean): Promise<LPost & { media: string; kind: 'image' | 'video' }> {
    for (let i = 0; i < 3; i++) {
        const page = Math.floor(Math.random() * 30) + 1;
        const d = await get(`https://lahelu.com/api/post/get-posts?feed=1&page=${page}`);
        const posts: LPost[] = (d?.postInfos || []).filter((p: LPost) => !p.isSensitive && (!onlyImage || p.type === 0));
        const withMedia = posts.map((p) => {
            const c = p.content?.find((x) => x.type === 0) || p.content?.find((x) => x.type === 1);
            return c ? { ...p, media: c.value, kind: (c.type === 1 || /\.mp4/i.test(c.value) ? 'video' : 'image') as 'image' | 'video' } : null;
        }).filter(Boolean) as any[];
        if (withMedia.length) return pick(withMedia);
    }
    throw new Error('Gagal mengambil postingan lahelu');
}
const laheluResult = (req: Request, p: Awaited<ReturnType<typeof lahelu>>) => ({
    id: p.postId, title: p.title, kind: p.kind,
    url: proxy(req, p.media, 'https://lahelu.com/', `lahelu-${p.postId}.${p.kind === 'video' ? 'mp4' : 'webp'}`),
    hashtags: p.hashtags || [], upvotes: p.totalUpvotes ?? 0, comments: p.totalComments ?? 0,
    source: `https://lahelu.com/post/${p.postId}`
});
export const randomLahelu = wrap(async (req, res) => ok(res, { type: 'lahelu', ...laheluResult(req, await lahelu(false)) }));

// ---------- Meme Indonesia ----------
export const randomMeme = wrap(async (req, res) => {
    try {
        const d = await get('https://meme-api.com/gimme/memeindonesia/20');
        const list = (d?.memes || []).filter((m: any) => m?.url && !m.nsfw && !m.spoiler && /\.(jpe?g|png|gif|webp)$/i.test(m.url));
        if (list.length) {
            const m = pick(list) as any;
            return ok(res, { type: 'meme', title: m.title, kind: 'image', url: proxy(req, m.url, undefined, 'meme.' + (m.url.split('.').pop() || 'jpg')), source: m.postLink });
        }
    } catch (e) { /* cadangan lahelu */ }
    return ok(res, { type: 'meme', ...laheluResult(req, await lahelu(true)) });
});

// ---------- Quotes image (dirender sendiri di server Ayaka) ----------
const QUOTES: [string, string][] = [
    ['Kesuksesan adalah hasil dari persiapan, kerja keras, dan belajar dari kegagalan.', 'Colin Powell'],
    ['Jangan takut gagal, takutlah tidak mencoba.', 'Anonim'],
    ['Setiap hari adalah kesempatan baru untuk menjadi lebih baik.', 'Anonim'],
    ['Keberanian bukanlah tidak adanya rasa takut, tapi kemampuan untuk menghadapinya.', 'Nelson Mandela'],
    ['Belajarlah dari masa lalu, hiduplah untuk masa kini, dan rencanakan masa depan.', 'Albert Einstein'],
    ['Orang sukses adalah mereka yang bangkit setiap kali jatuh.', 'Anonim'],
    ['Kesabaran adalah kunci menuju kesuksesan.', 'Pepatah'],
    ['Jadilah perubahan yang ingin kamu lihat di dunia.', 'Mahatma Gandhi'],
    ['Mimpi besar dan beranilah gagal.', 'Norman Vaughan'],
    ['Pendidikan adalah senjata paling ampuh untuk mengubah dunia.', 'Nelson Mandela'],
    ['Hidup itu seperti bersepeda. Untuk menjaga keseimbangan, kamu harus terus bergerak.', 'Albert Einstein'],
    ['Tidak ada yang mustahil bagi mereka yang mau berusaha.', 'Alexander Agung'],
    ['Lakukan yang terbaik, sampai kamu tahu yang lebih baik. Lalu lakukan yang lebih baik.', 'Maya Angelou'],
    ['Satu-satunya cara untuk melakukan pekerjaan hebat adalah mencintai apa yang kamu kerjakan.', 'Steve Jobs'],
    ['Jangan menunggu kesempatan. Ciptakanlah.', 'George Bernard Shaw'],
    ['Kegagalan hanyalah kesempatan untuk memulai lagi dengan lebih cerdas.', 'Henry Ford'],
    ['Waktu adalah hal yang paling berharga, jangan sia-siakan untuk hal yang tidak penting.', 'Anonim'],
    ['Bermimpilah setinggi langit. Jika engkau jatuh, engkau akan jatuh di antara bintang-bintang.', 'Soekarno'],
    ['Habis gelap terbitlah terang.', 'R.A. Kartini'],
    ['Hidup yang tidak dipertaruhkan tidak akan pernah dimenangkan.', 'Sutan Sjahrir'],
    ['Musuh yang paling berbahaya di atas dunia ini adalah penakut dan bimbang.', 'Andi Hakim Nasution'],
    ['Kebahagiaan bukan sesuatu yang sudah jadi. Ia datang dari tindakanmu sendiri.', 'Dalai Lama'],
    ['Orang yang berhenti belajar akan menjadi pemilik masa lalu.', 'Anonim'],
    ['Percayalah pada dirimu sendiri, dan semua yang kamu miliki.', 'Christian D. Larson']
];
const THEMES = [
    ['#0f2027', '#2c5364', '#ffffff', '#7fdbff'], ['#3a1c71', '#d76d77', '#ffffff', '#ffe29f'], ['#141e30', '#243b55', '#ffffff', '#f6d365'],
    ['#232526', '#414345', '#ffffff', '#ff9a9e'], ['#1d4350', '#a43931', '#ffffff', '#fbd786'], ['#0b486b', '#f56217', '#ffffff', '#ffffff'],
    ['#42275a', '#734b6d', '#ffffff', '#c3aed6'], ['#16222a', '#3a6073', '#ffffff', '#a8edea']
];
function quoteSvg(text: string, author: string, theme: string[]) {
    const W = 1080, H = 1080;
    const lines = wrapLines(text, 24, 9);
    const fs = lines.length > 6 ? 54 : 62, lh = fs * 1.35;
    const top = H / 2 - (lines.length * lh) / 2 + fs * 0.4;
    const body = lines.map((l, i) => `<text x="${W / 2}" y="${top + i * lh}" font-size="${fs}" font-weight="700" text-anchor="middle" fill="${theme[2]}">${esc(l)}</text>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${theme[0]}"/><stop offset="1" stop-color="${theme[1]}"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#g)"/>
<rect x="60" y="60" width="${W - 120}" height="${H - 120}" rx="36" fill="none" stroke="${theme[3]}" stroke-opacity="0.35" stroke-width="4"/>
<text x="${W / 2}" y="${top - lh - 10}" font-size="160" font-weight="700" text-anchor="middle" fill="${theme[3]}" fill-opacity="0.8">“</text>
${body}
<text x="${W / 2}" y="${top + lines.length * lh + 40}" font-size="40" text-anchor="middle" fill="${theme[3]}">— ${esc(author)}</text>
<text x="${W / 2}" y="${H - 100}" font-size="28" text-anchor="middle" fill="#ffffff" fill-opacity="0.55">${CREATOR}</text>
</svg>`;
}
export const randomQuotesimage = wrap(async (req, res) => {
    const idArg = q(req, 'id');
    let id = idArg === '' ? Math.floor(Math.random() * QUOTES.length) : Number(idArg);
    if (!Number.isInteger(id) || id < 0 || id >= QUOTES.length) throw bad(`Parameter 'id' harus 0 - ${QUOTES.length - 1}`);
    const [text, author] = QUOTES[id];
    const theme = THEMES[id % THEMES.length];
    if (/^(image|png)$/i.test(q(req, 'format', 'type'))) return sendImage(res, await svgToPng(quoteSvg(text, author, theme)), 'image/png');
    const base = req.baseUrl || 'https://ayakasync-am.my.id/api/v1';
    const key = req.apiKey ? `&apikey=${encodeURIComponent(req.apiKey)}` : '';
    return ok(res, { type: 'quotesimage', id, quote: text, author, url: `${base}/random/quotesimage?id=${id}&format=image${key}` });
});

// ---------- Anime / reaksi (29 tipe) ----------
export const ANIME_TYPES = ['waifu', 'neko', 'shinobu', 'megumin', 'bully', 'cuddle', 'cry', 'hug', 'awoo', 'kiss', 'lick', 'pat', 'smug', 'bonk', 'yeet', 'blush', 'smile', 'wave', 'highfive', 'handhold', 'nom', 'bite', 'glomp', 'slap', 'kill', 'happy', 'poke', 'dance', 'cringe'];
// Tipe tanpa sumber hidup dipetakan ke tipe terdekat (sama seperti versi aslinya)
const ALIAS: Record<string, string> = { shinobu: 'waifu', megumin: 'waifu', bully: 'bonk', awoo: 'happy', glomp: 'hug', kill: 'slap', cringe: 'smile' };
export const randomAnime = wrap(async (req, res) => {
    const want = q(req, 'type', 'tipe').toLowerCase() || pick(ANIME_TYPES);
    if (!ANIME_TYPES.includes(want)) throw bad(`Parameter 'type' tidak dikenal. Pilihan: ${ANIME_TYPES.join(', ')}`);
    let url = '', anime = '';
    if (want === 'lick') {
        url = (await get('https://api.otakugifs.xyz/gif?reaction=lick&format=gif'))?.url || '';
    } else {
        const r = (await get(`https://nekos.best/api/v2/${ALIAS[want] || want}`, BOT))?.results?.[0] || {};
        url = r.url || ''; anime = r.anime_name || r.artist_name || '';
    }
    if (!url) return fail(res, 502, `Gagal mengambil gambar ${want}`);
    const ext = (url.split('?')[0].split('.').pop() || 'png').toLowerCase();
    return ok(res, { type: want, title: `Random ${want.toUpperCase()}`, kind: ext === 'gif' ? 'gif' : 'image', ...(anime ? { anime } : {}), url: proxy(req, url, undefined, `${want}.${ext}`), types: ANIME_TYPES });
});

export const randomRoutes: Record<string, Handler> = {
    barandom: randomBarandom,
    cecanindo: randomCecanindo,
    cecanchina: randomCecanchina,
    cecanjepang: randomCecanjepang,
    cecankorea: randomCecankorea,
    cecanthai: randomCecanthai,
    cecanvietnam: randomCecanvietnam,
    ppcouple: randomPpcouple,
    meme: randomMeme,
    lahelu: randomLahelu,
    quotesimage: randomQuotesimage,
    anime: randomAnime
};
