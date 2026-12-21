/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint random tambahan (padanan /api/random & /api/wallpaper BetaBotz) — diproses server Ayaka sendiri
 */
import { ok, q, pick, wrap, proxy, getJson, Handler } from '../_ayaka';
import { KATA, QUOTES_ANIME } from './_katakata';

const kata = (name: string): Handler => wrap(async (req, res) => {
    const list = KATA[name];
    return ok(res, pick(list));
});
export const randomKataRoutes: Record<string, Handler> = Object.fromEntries(Object.keys(KATA).map((k) => [k, kata(k)]));

// Tau gak sih (fakta unik) — dataset terbuka Aiinne/scrape
randomKataRoutes.taugasih = wrap(async (req, res) => {
    const list = await getJson('https://raw.githubusercontent.com/Aiinne/scrape/main/taugasih.json');
    const good = (Array.isArray(list) ? list : []).filter((x: any) => typeof x === 'string' && x.trim().length > 20);
    if (!good.length) throw new Error('Dataset taugasih kosong');
    return ok(res, { taugasih: pick(good) });
});
// Quotes anime (array seperti BetaBotz, ambil acak di sisi klien)
randomKataRoutes.quotesanime = wrap(async (req, res) => {
    const n = Math.max(1, Math.min(QUOTES_ANIME.length, Number(q(req, 'limit')) || QUOTES_ANIME.length));
    return ok(res, [...QUOTES_ANIME].sort(() => Math.random() - 0.5).slice(0, n));
});

// ---------- wallpaper ----------
async function wallhaven(params: string) {
    const d = await getJson(`https://wallhaven.cc/api/v1/search?purity=100&sorting=random&${params}&seed=${Math.random().toString(36).slice(2, 8)}`, 60e3);
    const list = (d?.data || []).filter((x: any) => x.purity === 'sfw');
    if (!list.length) throw new Error('Gagal mengambil wallpaper');
    return list;
}
const wall = (params: string, title: string): Handler => wrap(async (req, res) => {
    const it = pick(await wallhaven(params));
    return ok(res, { title, id: it.id, resolution: it.resolution, category: it.category, colors: it.colors || [],
        url: proxy(req, it.path, 'https://wallhaven.cc/', `wallpaper-${it.id}.${String(it.file_type || 'image/jpg').split('/')[1]}`), direct: it.path,
        thumbnail: it.thumbs?.large || '', source: it.url });
});
export const wallpaperRoutes: Record<string, Handler> = {
    wallhp: wall('ratios=9x16,9x18,9x19.5,9x20,10x16&categories=100', 'Wallpaper HP (General)'),
    wallhp2: wall('ratios=9x16,9x18,9x19.5,9x20,10x16&categories=010', 'Wallpaper HP (Anime)'),
    darkjokes: wrap(async (req, res) => {
        const list = await getJson('https://raw.githubusercontent.com/Aiinne/scrape/main/darkjoke.json');
        const it = pick((Array.isArray(list) ? list : []).filter((x: any) => x?.image));
        if (!it) throw new Error('Dataset darkjoke kosong');
        return ok(res, { title: 'Dark Jokes', url: proxy(req, it.image, undefined, 'darkjoke.jpg'), direct: it.image });
    })
};
