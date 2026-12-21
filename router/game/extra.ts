/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint game tambahan (padanan plugin game BetaBotz-MD2) — semua diproses server Ayaka sendiri:
 * - dataset terbuka GitHub (cache 6 jam), dataset buatan AyakaSync, PokeAPI, Project Amber (Genshin), Imgflip
 */
import axios from 'axios';
import { Request } from '../_types';
import { ok, q, pick, rand, wrap, proxy, getJson, Handler, UA } from '../_ayaka';
import * as D from './_data_extra';

const clue = (ans: string) => String(ans).replace(/[A-Za-z0-9]/g, (c, i) => (i === 0 ? c : '_'));
const idxOf = (req: Request, len: number) => {
    const idx = q(req, 'index', 'id');
    return idx !== '' && !isNaN(Number(idx)) ? Math.max(0, Math.min(len - 1, Number(idx))) : Math.floor(Math.random() * len);
};
const fromList = (game: string, list: () => Promise<any[]> | any[], map: (it: any, req: Request) => any, timeout = 60): Handler => wrap(async (req, res) => {
    const arr = (await list()).filter(Boolean);
    if (!arr.length) throw new Error(`Dataset ${game} kosong`);
    const index = idxOf(req, arr.length);
    return ok(res, { game, index, total: arr.length, ...map(arr[index], req), timeout_sec: timeout });
});

const GH = {
    dimas: 'https://raw.githubusercontent.com/DimasMahardika24/DB-Games/main',
    bochil: 'https://raw.githubusercontent.com/BochilTeam/database/master/games',
    kotzyy: 'https://raw.githubusercontent.com/Kotzyy/Database/main',
    itsuki: 'https://raw.githubusercontent.com/Itsukichann/database/main'
};
const gh = (base: string, name: string) => async () => { const d = await getJson(`${base}/${name}.json`); return Array.isArray(d) ? d : []; };
// File JSON yang tidak valid (kunci tanpa kutip / koma lebih): ambil pasangan kunci dengan regex
async function lenient(url: string, keys: string[]) {
    const { data } = await axios.get(url, { timeout: 15000, responseType: 'text', transformResponse: (x) => x, headers: { 'User-Agent': UA } });
    const re = new RegExp(keys.map((k) => `["']?${k}["']?\\s*:\\s*(["'])((?:\\\\.|(?!\\1).)*)\\1`).join('[\\s\\S]{0,4000}?'), 'g');
    const out: Record<string, string>[] = [];
    let m: RegExpExecArray | null;
    while ((m = re.exec(String(data)))) {
        const o: Record<string, string> = {};
        keys.forEach((k, i) => { o[k] = m![2 + i * 2].replace(/\\n/g, '\n').replace(/\\(.)/g, '$1'); });
        out.push(o);
    }
    return out;
}
const lcache = new Map<string, { t: number; v: any[] }>();
const lenientCached = (url: string, keys: string[]) => async () => {
    const c = lcache.get(url);
    if (c && Date.now() - c.t < 6 * 3600e3) return c.v;
    const v = await lenient(url, keys);
    lcache.set(url, { t: Date.now(), v });
    return v;
};
const opts = (it: any) => ({ soal: it.soal, pilihan: it.pilihan, pilihan_huruf: it.pilihan.map((p: string, i: number) => `${String.fromCharCode(65 + i)}. ${p}`), jawaban: it.jawaban, jawaban_huruf: String.fromCharCode(65 + it.pilihan.indexOf(it.jawaban)) });

// ---------- dataset GitHub terbuka ----------
export const gameTebakbuah = fromList('tebakbuah', gh(GH.dimas, 'tebakbuah'), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakhewan = fromList('tebakhewan', gh(GH.dimas, 'tebakhewan'), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakclubbola = fromList('tebakclubbola', gh(GH.dimas, 'clubbola'), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakjkt48 = fromList('tebakjkt48', gh(GH.dimas, 'tebakjkt48'), (it, req) => ({ soal: 'Siapakah member JKT48 ini?', img: proxy(req, it.img), img_direct: it.img, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebaklogo = fromList('tebaklogo', gh(GH.dimas, 'tebaklogo'), (it, req) => ({ soal: 'Logo apakah ini?', deskripsi: it.deskripsi || '', img: proxy(req, it.img), img_direct: it.img, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakmakanan = fromList('tebakmakanan', gh(GH.dimas, 'tebakmakanan'), (it, req) => ({ soal: 'Makanan apakah ini?', deskripsi: it.deskripsi || '', img: proxy(req, it.img), img_direct: it.img, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebaknegara = fromList('tebaknegara', gh(GH.dimas, 'tebaknegara'), (it) => ({ soal: `Di negara manakah ${it.tempat} berada?`, tempat: it.tempat, jawaban: it.negara, clue: clue(it.negara) }));
export const gameTebaknamatokoh = fromList('tebaknamatokoh', gh(GH.dimas, 'tebaktokoh'), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebaktempat = fromList('tebaktempat', gh(GH.dimas, 'tebakkota'), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakkalimat = fromList('tebakkalimat', gh(GH.bochil, 'tebakkalimat'), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebaklirik = fromList('tebaklirik', gh(GH.bochil, 'tebaklirik'), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTekateki = fromList('tekateki', gh(GH.bochil, 'tekateki'), (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakjenaka = fromList('tebakjenaka', async () => (await gh(GH.kotzyy, 'tebakjenaka')()).map((x: any) => x?.result || x), (it) => ({ soal: it.pertanyaan, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebaklagu = fromList('tebaklagu', gh(GH.itsuki, 'tebaklagu'), (it, req) => ({ soal: 'Tebak judul lagu dari potongan audio berikut', lagu: proxy(req, it.lagu, undefined, 'tebaklagu.mp3'), lagu_direct: it.lagu, artis: it.artis, jawaban: it.judul, clue: clue(it.judul) }));
export const gameTebakanime = fromList('tebakanime', lenientCached(`${GH.itsuki}/tebakanime.json`, ['img', 'jawaban']), (it, req) => ({ soal: 'Anime apakah ini?', img: proxy(req, it.img), img_direct: it.img, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakchara = fromList('tebakchara', lenientCached(`${GH.kotzyy}/tebakchara.json`, ['name', 'image', 'desc', 'url']), (it, req) => ({
    soal: 'Siapakah karakter anime ini?', img: proxy(req, it.image), img_direct: it.image, jawaban: it.name, deskripsi: String(it.desc || '').slice(0, 400), source: it.url, clue: clue(it.name)
}));
export const gameFamily1002 = fromList('family100-2', () => D.FAMILY100_V2, (it) => ({ soal: it.soal, jawaban: it.jawaban, total_jawaban: it.jawaban.length }), 90);

// ---------- dataset buatan AyakaSync ----------
export const gameSingkatan = fromList('singkatan', () => D.SINGKATAN, (it) => ({ soal: `Apa kepanjangan dari ${it.singkatan}?`, singkatan: it.singkatan, deskripsi: it.deskripsi, kepanjangan: it.kepanjangan, jawaban: it.kepanjangan }));
export const gameKuisislami = fromList('kuisislami', () => D.KUIS_ISLAMI, (it) => ({ ...opts(it), penjelasan: it.penjelasan || '' }));
export const gameKuismerdeka = fromList('kuismerdeka', () => D.KUIS_MERDEKA, (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakkode = fromList('tebakkode', () => D.TEBAK_KODE, (it) => ({ ...opts(it), bahasa: it.bahasa }));
export const gameTebakwallet = fromList('tebakwallet', () => D.TEBAK_WALLET, (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakepep = fromList('tebakepep', () => D.TEBAK_FF, (it) => ({ soal: it.soal, deskripsi: it.deskripsi, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakpresiden = fromList('tebakpresiden', () => D.TEBAK_PRESIDEN, (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakpemainbola = fromList('tebakpemainbola', () => D.TEBAK_PEMAIN_BOLA, (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakdrakor = fromList('tebakdrakor', () => D.TEBAK_DRAKOR, (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakpop = fromList('tebakpop', () => D.TEBAK_KPOP, (it) => ({ soal: it.soal, deskripsi: it.deskripsi, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakheroml = fromList('tebakheroml', () => D.TEBAK_HEROML, (it) => ({ soal: it.soal, deskripsi: it.deskripsi, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakemoji = fromList('tebakemoji', () => D.TEBAK_EMOJI, (it) => ({ soal: it.soal, emoticon: it.emoticon, deskripsi: it.deskripsi, jawaban: it.jawaban, clue: clue(it.jawaban) }));

// ---------- dibuat langsung dari API publik ----------
export const gameTebakpokemon = wrap(async (req, res) => {
    const id = Number(q(req, 'id')) || rand(1, 1025);
    const d = await getJson(`https://pokeapi.co/api/v2/pokemon/${id}`, 24 * 3600e3);
    const img = d?.sprites?.other?.['official-artwork']?.front_default || d?.sprites?.front_default;
    if (!img) throw new Error('Gagal mengambil data pokemon');
    const name = String(d.name).replace(/-/g, ' ');
    return ok(res, { game: 'tebakpokemon', id: d.id, soal: 'Pokemon apakah ini?', img: proxy(req, img, undefined, `pokemon-${d.id}.png`), img_direct: img,
        tipe: (d.types || []).map((t: any) => t.type.name), jawaban: name, clue: clue(name), timeout_sec: 60 });
});

export const gameTebakgenshin = wrap(async (req, res) => {
    const d = await getJson('https://gi.yatta.moe/api/v2/en/avatar', 24 * 3600e3);
    const list = Object.values(d?.data?.items || {}).filter((x: any) => x?.name && x?.icon && !/^(Traveler|Aether|Lumine)$/i.test(x.name)) as any[];
    if (!list.length) throw new Error('Gagal mengambil data karakter Genshin');
    const it = list[idxOf(req, list.length)];
    const img = `https://gi.yatta.moe/assets/UI/${it.icon}.png`;
    const EL: Record<string, string> = { Fire: 'Pyro', Water: 'Hydro', Wind: 'Anemo', Electric: 'Electro', Ice: 'Cryo', Rock: 'Geo', Grass: 'Dendro' };
    const weapon = String(it.weaponType || '').replace('WEAPON_', '').replace('SWORD_ONE_HAND', 'Sword').replace('POLE', 'Polearm').replace('CATALYST', 'Catalyst').toLowerCase();
    return ok(res, { game: 'tebak-genshin', total: list.length, soal: 'Siapakah karakter Genshin Impact ini?', img: proxy(req, img, undefined, `${it.route || 'genshin'}.png`), img_direct: img,
        deskripsi: `Bintang ${it.rank}, elemen ${EL[it.element] || it.element}, senjata ${weapon}, region ${String(it.region || '-').toLowerCase()}`,
        jawaban: it.name, clue: clue(it.name), timeout_sec: 60 });
});

export const gameTebakmeme = wrap(async (req, res) => {
    const d = await getJson('https://api.imgflip.com/get_memes', 24 * 3600e3);
    const list = d?.data?.memes || [];
    if (!list.length) throw new Error('Gagal mengambil daftar meme');
    const it = list[idxOf(req, list.length)];
    return ok(res, { game: 'tebakmeme', total: list.length, soal: 'Apa nama template meme ini?', img: proxy(req, it.url, undefined, `meme-${it.id}.jpg`), img_direct: it.url,
        jawaban: it.name, hint: clue(it.name), timeout_sec: 60 });
});

export const gameExtraRoutes: Record<string, Handler> = {
    'family100-2': gameFamily1002, kuisislami: gameKuisislami, kuismerdeka: gameKuismerdeka, singkatan: gameSingkatan,
    'tebak-genshin': gameTebakgenshin, tebakanime: gameTebakanime, tebakbuah: gameTebakbuah, tebakchara: gameTebakchara,
    tebakclubbola: gameTebakclubbola, tebakdrakor: gameTebakdrakor, tebakemoji: gameTebakemoji, tebakepep: gameTebakepep,
    tebakheroml: gameTebakheroml, tebakhewan: gameTebakhewan, tebakjenaka: gameTebakjenaka, tebakjkt48: gameTebakjkt48,
    tebakkalimat: gameTebakkalimat, tebakkode: gameTebakkode, tebaklagu: gameTebaklagu, tebaklirik: gameTebaklirik,
    tebaklogo: gameTebaklogo, tebakmakanan: gameTebakmakanan, tebakmeme: gameTebakmeme, tebaknamatokoh: gameTebaknamatokoh,
    tebaknegara: gameTebaknegara, tebakpemainbola: gameTebakpemainbola, tebakpokemon: gameTebakpokemon, tebakpop: gameTebakpop,
    tebakpresiden: gameTebakpresiden, tebaktempat: gameTebaktempat, tebakwallet: gameTebakwallet, tekateki: gameTekateki
};
void pick;
