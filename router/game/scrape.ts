/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint game pindahan dari github.com/pam873853-source/Scrape (scrape/game)
 * Soal diambil langsung oleh server Ayaka dari dataset terbuka BochilTeam/database (cache 6 jam)
 */
import { Request } from '../_types';
import { ok, q, pick, rand, wrap, bad, proxy, getJson, Handler } from '../_ayaka';

const DB = 'https://raw.githubusercontent.com/BochilTeam/database/master/games';

async function soal(req: Request, name: string) {
    const list = await getJson(`${DB}/${name}.json`);
    if (!Array.isArray(list) || !list.length) throw new Error(`Dataset ${name} kosong`);
    const idx = q(req, 'index', 'id');
    const i = idx !== '' && !isNaN(Number(idx)) ? Math.max(0, Math.min(list.length - 1, Number(idx))) : Math.floor(Math.random() * list.length);
    return { index: i, total: list.length, item: list[i] };
}
const clue = (ans: string) => String(ans).replace(/[A-Za-z0-9]/g, (c, i) => (i === 0 ? c : '_'));

const simple = (name: string, map: (it: any, req: Request) => any): Handler => wrap(async (req, res) => {
    const { index, total, item } = await soal(req, name);
    return ok(res, { game: name, index, total, ...map(item, req), timeout_sec: 60 });
});

export const gameAsahotak = simple('asahotak', (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameCaklontong = simple('caklontong', (it) => ({ soal: it.soal, jawaban: it.jawaban, deskripsi: it.deskripsi || '', clue: clue(it.jawaban) }));
export const gameSiapakahaku = simple('siapakahaku', (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameSusunkata = simple('susunkata', (it) => ({ soal: it.soal, tipe: it.tipe || '', jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakkata = simple('tebakkata', (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebaktebakan = simple('tebaktebakan', (it) => ({ soal: it.soal, jawaban: it.jawaban, clue: clue(it.jawaban) }));
export const gameTebakkimia = simple('tebakkimia', (it) => ({ soal: `Apa lambang unsur kimia dari ${it.unsur}?`, unsur: it.unsur, lambang: it.lambang, jawaban: it.lambang }));
export const gameTebakgambar = simple('tebakgambar', (it, req) => ({
    soal: 'Tebak maksud dari gambar berikut', img: proxy(req, it.img, 'https://www.cademedia.com/'), img_direct: it.img,
    jawaban: it.jawaban, deskripsi: it.deskripsi || '', clue: clue(it.jawaban)
}));
const flagEmoji = (cc: string) => /^[A-Za-z]{2}$/.test(cc) ? String.fromCodePoint(...cc.toUpperCase().split('').map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : '';
export const gameTebakbendera = simple('tebakbendera', (it, req) => {
    const img = String(it.img || '').replace(/\/\d+px-/, '/320px-');
    return { soal: 'Bendera negara apakah ini?', flag: flagEmoji(it.flag), code: it.flag, img: proxy(req, img), img_direct: img, jawaban: it.name, clue: clue(it.name) };
});
export const gameFamily100 = simple('family100', (it) => ({ soal: it.soal, jawaban: it.jawaban, total_jawaban: (it.jawaban || []).length, points: [100, 80, 60, 40, 20, 10].slice(0, (it.jawaban || []).length) }));

// Math: soal hitungan dibuat langsung di server
const MODES: Record<string, { range: [number, number]; ops: string[]; time: number; reward: number }> = {
    noob: { range: [1, 10], ops: ['+', '-'], time: 15, reward: 100 },
    easy: { range: [1, 50], ops: ['+', '-'], time: 20, reward: 250 },
    medium: { range: [10, 100], ops: ['+', '-', '*'], time: 30, reward: 500 },
    hard: { range: [50, 500], ops: ['+', '-', '*', '/'], time: 45, reward: 1000 },
    extreme: { range: [100, 9999], ops: ['*', '/'], time: 60, reward: 2500 }
};
export const gameMath = wrap(async (req, res) => {
    const mode = (q(req, 'mode', 'level') || 'medium').toLowerCase();
    const m = MODES[mode];
    if (!m) throw bad(`Mode tidak valid. Pilihan: ${Object.keys(MODES).join(', ')}`);
    const op = pick(m.ops);
    let a = rand(...m.range), b = rand(...m.range);
    if (op === '/') { b = rand(2, Math.max(2, Math.min(50, m.range[1] / 10))); a = b * rand(2, Math.max(3, Math.floor(m.range[1] / b))); }
    if (op === '-' && b > a) [a, b] = [b, a];
    const jawaban = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
    const sym = op === '*' ? '×' : op === '/' ? '÷' : op;
    return ok(res, { game: 'math', mode, soal: `${a} ${sym} ${b} = ?`, a, b, operator: sym, jawaban, timeout_sec: m.time, reward: m.reward, modes: Object.keys(MODES) });
});

export const gameTebakangka = wrap(async (req, res) => {
    const max = Math.min(1000, Math.max(2, Number(q(req, 'max')) || 10));
    const secret = rand(1, max);
    const g = q(req, 'guess', 'tebak', 'text');
    if (!g) return ok(res, { game: 'tebakangka', soal: `Tebak angka 1-${max}`, max, jawaban: secret });
    const guess = parseInt(g, 10);
    if (isNaN(guess) || guess < 1 || guess > max) throw bad(`Parameter 'guess' harus angka 1-${max}`);
    return ok(res, { game: 'tebakangka', max, guess, jawaban: secret, benar: guess === secret });
});
