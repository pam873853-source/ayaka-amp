/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint islamic tambahan (padanan /api/muslim BetaBotz): kisah nabi, tafsir surah, niat sholat per waktu.
 */
import { ok, q, wrap, bad, Handler, getJson, pick } from '../_ayaka';
import { NIAT_SHOLAT } from './_data';

const NABI = ['Adam', 'Idris', 'Nuh', 'Hud', 'Sholeh', 'Ibrahim', 'Luth', 'Ismail', 'Ishaq', 'Yaqub', 'Yusuf', 'Ayyub', 'Syuaib', 'Musa', 'Harun', 'Dzulkifli', 'Daud', 'Sulaiman', 'Ilyas', 'Ilyasa', 'Yunus', 'Zakariya', 'Yahya', 'Isa', 'Muhammad'];
const NABI_SRC = (n: string) => `https://raw.githubusercontent.com/Aiinne/scrape/main/data/kisahnabi/${n}.json`;
const norm = (s: string) => s.toLowerCase().replace(/^nabi\s+/, '').replace(/\s*(as|a\.s|saw)\.?$/, '').replace(/[^a-z]/g, '');
const ALIAS: Record<string, string> = { saleh: 'Sholeh', shaleh: 'Sholeh', soleh: 'Sholeh', yakub: 'Yaqub', syuaib: 'Syuaib', syuib: 'Syuaib', zakaria: 'Zakariya', ilyasa: 'Ilyasa', ilyasa_: 'Ilyasa', isa: 'Isa', ishak: 'Ishaq', luth: 'Luth', lut: 'Luth', dzulkifl: 'Dzulkifli', zulkifli: 'Zulkifli' };

const kisahnabi: Handler = wrap(async (req, res) => {
    const raw = q(req, 'nabi', 'text', 'q');
    const key = raw ? norm(raw) : '';
    const nama = !key ? pick(NABI) : (NABI.find(n => n.toLowerCase() === key) || ALIAS[key] || NABI.find(n => n.toLowerCase().startsWith(key)));
    if (!nama || !NABI.includes(nama)) throw bad(`Nabi '${raw}' tidak ditemukan. Pilihan: ${NABI.join(', ')}`);
    const d = await getJson(NABI_SRC(nama), 24 * 3600e3);
    return ok(res, { nabi: d.name, tahun_kelahiran: d.thn_kelahiran, usia: d.usia, tempat: d.tmp, gambar: d.image_url || null, kisah: String(d.description || '').trim(), daftar_nabi: NABI });
});

const tafsirsurah: Handler = wrap(async (req, res) => {
    const n = parseInt(q(req, 'surah', 'nomor', 'text'), 10);
    if (!n || n < 1 || n > 114) throw bad("Parameter 'surah' wajib diisi (nomor 1-114)");
    const ayat = parseInt(q(req, 'ayat'), 10);
    const { data: d } = await getJson(`https://equran.id/api/v2/tafsir/${n}`, 24 * 3600e3);
    let tafsir = d.tafsir as { ayat: number; teks: string }[];
    if (ayat) { tafsir = tafsir.filter(t => t.ayat === ayat); if (!tafsir.length) throw bad(`Ayat ${ayat} tidak ada di surah ${d.namaLatin} (1-${d.jumlahAyat})`); }
    return ok(res, { nomor: d.nomor, nama: d.nama, nama_latin: d.namaLatin, arti: d.arti, jumlah_ayat: d.jumlahAyat, tempat_turun: d.tempatTurun, deskripsi: String(d.deskripsi || '').replace(/<[^>]+>/g, ''), tafsir, sumber: 'equran.id (Tafsir Kemenag)' });
});

const niat = (nama: string): Handler => wrap(async (_req, res) => {
    const n = NIAT_SHOLAT.find(x => x.nama.toLowerCase().includes(nama));
    if (!n) throw new Error('Data niat tidak tersedia');
    return ok(res, n);
});

export const islamicExtraRoutes: Record<string, Handler> = {
    kisahnabi, tafsirsurah,
    niatshubuh: niat('subuh'), niatdzuhur: niat('dzuhur'), niatashar: niat('ashar'), niatmaghrib: niat('maghrib'), niatisya: niat('isya')
};
