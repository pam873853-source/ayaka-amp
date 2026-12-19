/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint islamic pindahan dari github.com/pam873853-source/Scrape (scrape/islamic)
 * Jadwal sholat: api.myquran.com | Surah & ayat: equran.id
 */
import { ok, fail, q, pick, wrap, bad, getJson, proxy, Handler } from '../_ayaka';
import { ASMAUL_HUSNA, DOA_SINGKAT, DOA_HARIAN, NIAT_SHOLAT } from './_data';

const fixed = (result: any): Handler => wrap(async (_req, res) => ok(res, result));

export const islamicBismillah = fixed({ arab: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', latin: 'Bismillaahir-rahmaanir-rahiim', arti: 'Dengan nama Allah Yang Maha Pengasih, Maha Penyayang.' });
export const islamicIstighfar = fixed({ bacaan: "Astaghfirullahal'adzim", arab: 'أَسْتَغْفِرُ اللّٰهَ الْعَظِيْمَ', jumlah: 33, arti: 'Aku memohon ampun kepada Allah Yang Maha Agung.' });
export const islamicTasbih = fixed({ bacaan: 'Subhanallah', arab: 'سُبْحَانَ اللّٰهِ', jumlah: 33, arti: 'Maha Suci Allah.' });
export const islamicTahmid = fixed({ bacaan: 'Alhamdulillah', arab: 'اَلْحَمْدُ لِلّٰهِ', jumlah: 33, arti: 'Segala puji bagi Allah.' });
export const islamicTakbir = fixed({ bacaan: 'Allahu Akbar', arab: 'اَللّٰهُ أَكْبَرُ', jumlah: 33, arti: 'Allah Maha Besar.' });
export const islamicTahlil = fixed({ bacaan: 'Laa ilaaha illallah', arab: 'لَا إِلٰهَ إِلَّا اللّٰهُ', jumlah: 33, arti: 'Tiada Tuhan selain Allah.' });
export const islamicTahlilan = fixed({ bacaan: 'Laa ilaaha illallah', arab: 'لا إله إلا الله', jumlah: 100, arti: 'Tiada Tuhan selain Allah.' });
export const islamicDzikir = fixed({
    judul: 'Dzikir Pagi/Petang',
    bacaan: [
        { urutan: 1, bacaan: 'Ayat Kursi', jumlah: 1 },
        { urutan: 2, bacaan: 'Al-Ikhlas, Al-Falaq, An-Nas', jumlah: 3 },
        { urutan: 3, bacaan: 'Subhanallah', jumlah: 33 },
        { urutan: 4, bacaan: 'Alhamdulillah', jumlah: 33 },
        { urutan: 5, bacaan: 'Allahu Akbar', jumlah: 33 },
        { urutan: 6, bacaan: 'Laa ilaaha illallah', jumlah: 10 }
    ]
});
export const islamicWirid = fixed({
    judul: 'Wirid Setelah Sholat',
    bacaan: [
        { urutan: 1, bacaan: 'Istighfar', jumlah: 3 },
        { urutan: 2, bacaan: 'Allahumma antas salam wa minkas salam tabarakta ya dzal jalali wal ikram', jumlah: 1 },
        { urutan: 3, bacaan: 'Ayat Kursi', jumlah: 1 },
        { urutan: 4, bacaan: 'Tasbih 33, Tahmid 33, Takbir 33', jumlah: 99 },
        { urutan: 5, bacaan: 'Doa setelah sholat', jumlah: 1 }
    ]
});
export const islamicHadist = wrap(async (_req, res) => ok(res, pick([
    { hadist: 'Sesungguhnya amal itu tergantung niatnya.', riwayat: 'Bukhari-Muslim' },
    { hadist: 'Muslim yang baik adalah yang selamat muslim lainnya dari lisan dan tangannya.', riwayat: 'Bukhari-Muslim' },
    { hadist: 'Senyummu kepada saudaramu adalah sedekah.', riwayat: 'Tirmidzi' },
    { hadist: 'Barangsiapa beriman kepada Allah dan hari akhir, hendaklah ia berkata baik atau diam.', riwayat: 'Bukhari-Muslim' }
])));

export const islamicAsmaulhusna = wrap(async (req, res) => {
    const n = q(req, 'nomor', 'number', 'no');
    const fmt = (i: number) => { const m = ASMAUL_HUSNA[i].match(/^(.*?)\s*\((.*)\)$/); return { nomor: i + 1, nama: m ? m[1] : ASMAUL_HUSNA[i], arti: m ? m[2] : '' }; };
    if (n.toLowerCase() === 'all') return ok(res, { total: ASMAUL_HUSNA.length, list: ASMAUL_HUSNA.map((_x, i) => fmt(i)) });
    if (n) {
        const i = parseInt(n, 10) - 1;
        if (isNaN(i) || i < 0 || i >= ASMAUL_HUSNA.length) throw bad(`Nomor harus 1-${ASMAUL_HUSNA.length} (atau "all")`);
        return ok(res, fmt(i));
    }
    return ok(res, fmt(Math.floor(Math.random() * ASMAUL_HUSNA.length)));
});

export const islamicDoa = wrap(async (_req, res) => {
    const d = pick(DOA_SINGKAT);
    const i = d.indexOf(':');
    return ok(res, { nama: d.slice(0, i).trim(), bacaan: d.slice(i + 1).trim() });
});
export const islamicDoaharian = wrap(async (req, res) => {
    const key = q(req, 'query', 'q', 'text').toLowerCase();
    if (key === 'list' || key === 'all') return ok(res, { total: DOA_HARIAN.length, list: DOA_HARIAN });
    if (!key) return ok(res, pick(DOA_HARIAN));
    const found = DOA_HARIAN.filter((d) => d.nama.toLowerCase().includes(key));
    if (!found.length) return fail(res, 404, `Doa "${key}" tidak ditemukan. Pilihan: ${DOA_HARIAN.map((d) => d.nama).join(', ')}`);
    return ok(res, found.length === 1 ? found[0] : { total: found.length, list: found });
});
export const islamicNiatsholat = wrap(async (req, res) => {
    const key = q(req, 'sholat', 'nama', 'text').toLowerCase();
    if (!key) return ok(res, { total: NIAT_SHOLAT.length, list: NIAT_SHOLAT });
    const found = NIAT_SHOLAT.find((n) => n.nama.toLowerCase() === key);
    if (!found) throw bad(`Niat sholat "${key}" tidak ditemukan. Pilihan: ${NIAT_SHOLAT.map((n) => n.nama.toLowerCase()).join(', ')}`);
    return ok(res, found);
});

// ---------- Quran (equran.id) ----------
const EQ = 'https://equran.id/api/v2';
async function findSurah(input: string) {
    const list: any[] = (await getJson(`${EQ}/surat`, 24 * 3600e3)).data || [];
    if (/^\d+$/.test(input)) return list.find((s) => s.nomor === Number(input));
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '').replace(/^al|^an|^ar|^as|^at|^ad|^az/, '');
    const k = norm(input);
    return list.find((s) => norm(s.namaLatin) === k) || list.find((s) => norm(s.namaLatin).startsWith(k)) || list.find((s) => s.namaLatin.toLowerCase().includes(input.toLowerCase()));
}
export const islamicSurah = wrap(async (req, res) => {
    const input = q(req, 'surah', 'q', 'text', 'nomor');
    if (!input) throw bad("Parameter 'surah' wajib diisi (nama atau nomor 1-114). Contoh: al-ikhlas");
    const s = await findSurah(input);
    if (!s) return fail(res, 404, `Surah "${input}" tidak ditemukan`);
    const d = (await getJson(`${EQ}/surat/${s.nomor}`, 24 * 3600e3)).data;
    const ayatQ = q(req, 'ayat');
    let ayat = (d.ayat || []).map((a: any) => ({ nomor: a.nomorAyat, arab: a.teksArab, latin: a.teksLatin, arti: a.teksIndonesia, audio: proxy(req, a.audio?.['05'] || '') }));
    if (ayatQ) ayat = ayat.filter((a: any) => a.nomor === Number(ayatQ));
    return ok(res, {
        nomor: d.nomor, nama: d.nama, nama_latin: d.namaLatin, arti: d.arti, jumlah_ayat: d.jumlahAyat, tempat_turun: d.tempatTurun,
        deskripsi: String(d.deskripsi || '').replace(/<[^>]+>/g, ''), audio_full: proxy(req, d.audioFull?.['05'] || ''), ayat
    });
});
export const islamicRandomayat = wrap(async (req, res) => {
    const list: any[] = (await getJson(`${EQ}/surat`, 24 * 3600e3)).data || [];
    const s = pick(list);
    const d = (await getJson(`${EQ}/surat/${s.nomor}`, 24 * 3600e3)).data;
    const a = pick(d.ayat as any[]);
    return ok(res, { surah: d.namaLatin, nomor_surah: d.nomor, ayat: a.nomorAyat, arab: a.teksArab, latin: a.teksLatin, arti: a.teksIndonesia, audio: proxy(req, a.audio?.['05'] || '') });
});

// ---------- Jadwal sholat (myquran) ----------
export const islamicJadwalsholat = wrap(async (req, res) => {
    const kota = q(req, 'kota', 'city', 'text') || 'jakarta';
    const tanggal = q(req, 'tanggal', 'date') || new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) throw bad("Format 'tanggal' harus YYYY-MM-DD");
    const cari = await getJson(`https://api.myquran.com/v2/sholat/kota/cari/${encodeURIComponent(kota)}`, 24 * 3600e3);
    const list: any[] = Array.isArray(cari?.data) ? cari.data : [];
    if (!list.length) return fail(res, 404, `Kota "${kota}" tidak ditemukan`);
    const loc = list.find((x) => /^KOTA /i.test(x.lokasi)) || list[0];
    const [y, m, d] = tanggal.split('-');
    const j = await getJson(`https://api.myquran.com/v2/sholat/jadwal/${loc.id}/${y}/${m}/${d}`, 3600e3);
    if (!j?.data?.jadwal) return fail(res, 502, 'Gagal mengambil jadwal sholat');
    return ok(res, { kota: j.data.lokasi, daerah: j.data.daerah, id: loc.id, jadwal: j.data.jadwal, lokasi_lain: list.slice(0, 10).map((x) => x.lokasi) });
});
