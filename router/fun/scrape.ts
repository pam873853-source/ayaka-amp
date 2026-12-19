/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint fun pindahan dari github.com/pam873853-source/Scrape (scrape/fun)
 */
import { ok, q, pick, rand, wrap, bad, Handler } from '../_ayaka';

const need = (v: string, name: string, ex: string) => { if (!v) throw bad(`Parameter '${name}' wajib diisi. Contoh: ${ex}`); return v; };
const answer = (list: string[], ex: string): Handler => wrap(async (req, res) => {
    const text = need(q(req, 'text', 'q'), 'text', ex);
    return ok(res, { question: text, answer: pick(list) });
});
const randomText = (list: string[], key = 'text'): Handler => wrap(async (_req, res) => ok(res, { [key]: pick(list) }));

export const funAlay = wrap(async (req, res) => {
    const text = need(q(req, 'text'), 'text', 'aku anak alay');
    return ok(res, { original: text, result: text.split('').map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join('') });
});
export const funHilih = wrap(async (req, res) => {
    const text = need(q(req, 'text'), 'text', 'apa kabar semua');
    return ok(res, { original: text, result: text.replace(/[aiueo]/g, 'i').replace(/[AIUEO]/g, 'I') });
});
export const funReverse = wrap(async (req, res) => {
    const text = need(q(req, 'text'), 'text', 'ayaka sync');
    return ok(res, { original: text, result: Array.from(text).reverse().join('') });
});

export const funApakah = answer(['Ya', 'Tidak', 'Mungkin', 'Sangat mungkin', 'Jangan harap', 'Pasti', 'Ragu-ragu', 'Coba tanya lagi', 'Sudah jelas', 'Rahasia'], 'aku ganteng?');
export const funBisakah = answer(['Bisa', 'Tidak bisa', 'Bisa banget', 'Sulit', 'Mungkin saja', 'Pasti bisa', 'Jangan dipaksakan', 'Dengan usaha iya'], 'aku terbang?');
export const funKapankah = answer(['Besok', 'Minggu depan', 'Tahun depan', 'Tidak akan pernah', 'Sebentar lagi', 'Dalam 3 hari', 'Kapan-kapan', 'Saat kamu siap', 'Malam ini', 'Lusa'], 'aku kaya?');

export const funBucin = randomText([
    'Kamu itu seperti WiFi, tanpa kamu aku lemot.',
    'Kalau cinta itu buta, kenapa aku masih bisa lihat senyummu?',
    'Aku bukan matematikus, tapi aku bisa hitung hari tanpa kamu.',
    'Kamu itu vitamin, karena aku butuh kamu setiap hari.',
    'Jarak jauh bukan masalah, yang penting jarak hati dekat.'
]);
export const funDare = randomText([
    "Kirim voice note bilang 'Aku sayang kamu' ke kontak random.",
    'Ganti foto profil jadi meme selama 1 jam.',
    "Chat crush kamu 'Hai' sekarang.",
    "Post status 'Siapa yang mau jadi pacar aku?'",
    'Nyanyi lagu favorit kamu di voice note.',
    'Tirukan suara hewan favorit kamu.',
    'Ceritakan lelucon terburuk kamu.'
]);
export const funTruth = randomText([
    'Apa rahasia terbesar yang belum pernah kamu ceritakan?',
    'Siapa crush kamu saat ini?',
    'Pernah bohong ke orang tua? Tentang apa?',
    'Hal paling memalukan yang pernah kamu lakukan?',
    'Siapa orang yang paling kamu kagumi?',
    'Apa ketakutan terbesar kamu?',
    'Pernah selingkuh? Ceritakan.',
    'Apa kebiasaan buruk kamu?'
]);
export const funFakta = randomText([
    'Gurita punya 3 jantung.',
    'Madu tidak pernah basi.',
    'Paus biru adalah hewan terbesar di bumi.',
    'Jantung manusia berdetak sekitar 100.000 kali sehari.',
    'Ada lebih banyak pohon di bumi daripada bintang di Bima Sakti yang terlihat.',
    'Kucing tidak bisa merasakan rasa manis.',
    'Tulang manusia lebih kuat dari baja dengan berat yang sama.',
    'Air panas membeku lebih cepat daripada air dingin (Efek Mpemba).'
]);
export const funJoke = randomText([
    'Kenapa ayam menyeberang jalan? Karena mau ke seberang!',
    'Apa bedanya kamu sama wifi? Wifi masih ada yang nyari.',
    'Kenapa komputer dingin? Karena windows-nya terbuka.',
    'Apa yang lebih bodoh dari bodoh? Bodoh banget.',
    'Dokter: Anda butuh kacamata. Pasien: Saya sudah pakai kacamata. Dokter: Ya, jadi butuh yang bagus.',
    'Kenapa hantu tidak pernah bohong? Karena dia selalu jujur (transparent).',
    'Apa makanan favorit ninja? Kung-fu-tiao.',
    'Kenapa buku matematika sedih? Karena penuh masalah.',
    'Apa yang dikatakan 0 ke 8? Nice belt!',
    'Kenapa ikan tidak bisa main basket? Karena takut di-net.'
]);
export const funPantun = randomText([
    'Jalan-jalan ke pasar pagi\nJangan lupa beli pepaya\nKalau kamu merasa sepi\nChat aja, aku ada.',
    'Beli bakso di pinggir jalan\nJangan lupa minta kuahnya\nKalau cinta sudah di depan\nJangan sampai lewat saja.',
    'Pergi ke pantai bawa pelampung\nOmbak datang jangan takut\nKalau hatimu sedang bingung\nCerita ke aku, aku dengar.'
]);
export const funQuote = randomText([
    'Kesuksesan adalah hasil dari persiapan, kerja keras, dan belajar dari kegagalan. - Colin Powell',
    'Jangan takut gagal, takutlah tidak mencoba.',
    'Hidup ini singkat, jangan buang waktu untuk orang yang tidak menghargaimu.',
    'Setiap hari adalah kesempatan baru untuk menjadi lebih baik.',
    'Keberanian bukanlah tidak adanya rasa takut, tapi menghadapinya.',
    'Belajarlah dari masa lalu, hiduplah untuk masa kini, dan rencanakan masa depan.',
    'Orang sukses adalah mereka yang bangkit setelah jatuh.',
    'Kesabaran adalah kunci menuju kesuksesan.',
    'Jadilah perubahan yang ingin kamu lihat di dunia. - Gandhi',
    'Mimpi besar dan berani gagal. - Norman Vaughan'
], 'quote');

export const funEmot = wrap(async (req, res) => {
    const list = ['😀', '😂', '🤣', '😍', '🥰', '😎', '🤩', '🥳', '😭', '😤', '🤯', '👻', '🤖', '👽', '🎃', '💀', '🔥', '⭐', '💯', '🎉'];
    const n = Math.min(50, Math.max(1, Number(q(req, 'count')) || 10));
    const emojis = Array.from({ length: n }, () => pick(list));
    return ok(res, { count: n, emojis, text: emojis.join(' ') });
});

const slot = (name: string): Handler => wrap(async (_req, res) => {
    const e = ['🍒', '🍋', '🍊', '🍉', '⭐', '7️⃣', '💎', '🔔'];
    const reels = [pick(e), pick(e), pick(e)];
    const win = reels[0] === reels[1] && reels[1] === reels[2];
    return ok(res, { game: name, reels, win, message: win ? 'MENANG!' : 'Coba lagi ya!' });
});
export const funDadu = slot('dadu');
export const funKoin = slot('koin');

const check = (label: string): Handler => wrap(async (req, res) => {
    const target = need(q(req, 'name', 'text', 'target'), 'name', 'Ayaka');
    return ok(res, { check: label, target, score: rand(0, 100), unit: '%' });
});
export const funCantikcek = check('cantik');
export const funGantengcek = check('ganteng');

const typeCheck = (label: string, list: string[]): Handler => wrap(async (req, res) => {
    const name = q(req, 'name', 'text');
    return ok(res, { check: label, ...(name ? { name } : {}), type: pick(list), score: rand(60, 100), max: 100 });
});
export const funCewek = typeCheck('cewek', ['Cantik natural', 'Manis', 'Imut', 'Anggun', 'Tegas', 'Soft girl', 'Tomboy', 'Elegan', 'Cute', 'Glowing']);
export const funCowok = typeCheck('cowok', ['Ganteng', 'Maskulin', 'Softboy', 'Sigma', 'Badboy', 'Gentleman', 'Cool', 'Charming', 'Athletic', 'Nerd']);

const pair = (req: any) => {
    let a = q(req, 'name1', 'nama1', 'a'), b = q(req, 'name2', 'nama2', 'b');
    const text = q(req, 'text');
    if ((!a || !b) && text) { const p = text.split(/&|\bdan\b|\bsama\b|\|/i).map((s) => s.trim()).filter(Boolean); a = a || p[0]; b = b || p[1]; }
    if (!a || !b) throw bad("Parameter 'name1' dan 'name2' wajib diisi (atau text=nama1 & nama2)");
    return [a, b];
};
export const funJadian = wrap(async (req, res) => {
    const [a, b] = pair(req);
    const pct = rand(0, 100);
    const status = pct > 80 ? 'Cocok banget! 💍' : pct > 50 ? 'Ada chemistry 💕' : pct > 30 ? 'Masih bisa dicoba' : 'Kurang cocok 😅';
    return ok(res, { name1: a, name2: b, percentage: pct, status });
});
export const funJodoh = wrap(async (req, res) => {
    const [a, b] = pair(req);
    if (a.toLowerCase() === b.toLowerCase()) throw bad('Tidak bisa mengecek jodoh dengan diri sendiri');
    const pct = rand(1, 100);
    const status = pct > 80 ? 'JODOH SEPADAN! Cepat nikahin!' : pct > 60 ? 'COCOK BANGET! Lanjutkan ke pelaminan.' : pct > 40 ? 'LUMAYAN. Bisa dipertimbangkan.' : pct > 20 ? 'HMMM. Mending temenan aja deh.' : 'TIDAK COCOK. Jangan dipaksa, sakit hati nanti.';
    return ok(res, { name1: a, name2: b, percentage: pct, status });
});
export const funKhodam = wrap(async (req, res) => {
    const name = need(q(req, 'name', 'nama', 'text'), 'name', 'Ayaka');
    const list = ['Macan Putih', 'Naga Emas', 'Kuntilanak', 'Pocong', 'Genderuwo', 'Siluman Ular', 'Harimau Hitam', 'Babi Ngepet', 'Tuyul', 'Jenglot', 'Kaleng Kerupuk', 'Kipas Angin Cosmos', 'Sendal Jepit', 'Bantal Guling', 'Sapu Lidi', 'Kosong (Aura Lemah)'];
    return ok(res, { name, khodam: pick(list), aura: rand(1, 100), note: 'Awas, khodamnya bisa keluar kapan saja!' });
});
export const funRate = wrap(async (req, res) => {
    const text = need(q(req, 'text'), 'text', 'kecantikan aku');
    const pct = rand(0, 100);
    return ok(res, { text, rate: pct, bar: '█'.repeat(Math.floor(pct / 10)) + '░'.repeat(10 - Math.floor(pct / 10)) });
});
export const funSuit = wrap(async (req, res) => {
    const valid = ['batu', 'gunting', 'kertas'];
    const user = q(req, 'choice', 'pilihan', 'text').toLowerCase();
    if (!valid.includes(user)) throw bad("Parameter 'choice' wajib: batu, gunting, atau kertas");
    const bot = pick(valid);
    const win = (user === 'batu' && bot === 'gunting') || (user === 'gunting' && bot === 'kertas') || (user === 'kertas' && bot === 'batu');
    return ok(res, { user, bot, result: user === bot ? 'seri' : win ? 'menang' : 'kalah' });
});
const ZODIAK: Record<string, string> = {
    aries: '21 Mar - 19 Apr', taurus: '20 Apr - 20 Mei', gemini: '21 Mei - 20 Jun', cancer: '21 Jun - 22 Jul',
    leo: '23 Jul - 22 Agu', virgo: '23 Agu - 22 Sep', libra: '23 Sep - 22 Okt', scorpio: '23 Okt - 21 Nov',
    sagitarius: '22 Nov - 21 Des', capricorn: '22 Des - 19 Jan', aquarius: '20 Jan - 18 Feb', pisces: '19 Feb - 20 Mar'
};
export const funZodiak = wrap(async (req, res) => {
    const z = q(req, 'zodiak', 'zodiac', 'text').toLowerCase().replace('sagittarius', 'sagitarius');
    if (!z) return ok(res, { list: Object.entries(ZODIAK).map(([name, date]) => ({ name, date })) });
    if (!ZODIAK[z]) throw bad(`Zodiak tidak dikenal. Pilihan: ${Object.keys(ZODIAK).join(', ')}`);
    return ok(res, { zodiak: z, date: ZODIAK[z] });
});
