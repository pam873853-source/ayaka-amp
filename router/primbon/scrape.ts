/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint primbon (padanan /api/primbon BetaBotz) — server Ayaka membaca langsung primbon.com.
 */
import axios from 'axios';
import * as cheerio from 'cheerio';
import { ok, q, wrap, bad, Handler, UA } from '../_ayaka';

const BASE = 'https://www.primbon.com/';
const STOP = [/<\s*Hitung Kembali/i, /^Untuk mengetahui/i, /^Cek kembali/i, /^\*?Referensi/i, /^Masukkan /i, /^Hitung kembali/i, /^Cek juga/i];

async function fetchPage(path: string, method: 'get' | 'post', data: Record<string, any>) {
    const headers = { 'User-Agent': UA, Referer: BASE };
    const r = method === 'get'
        ? await axios.get(BASE + path, { params: data, responseType: 'arraybuffer', timeout: 20000, headers })
        : await axios.post(BASE + path, new URLSearchParams(Object.entries(data).map(([k, v]) => [k, String(v)])).toString(),
            { responseType: 'arraybuffer', timeout: 20000, headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' } });
    return new TextDecoder('latin1').decode(r.data);
}

function extract(html: string) {
    const $ = cheerio.load(html);
    const b = $('#body');
    b.find('script,style,ins,form,iframe,noscript,select').remove();
    b.find('h1,h2').each((i, el) => { if (i > 0 && $(el).text().trim().length > 40) $(el).replaceWith('\n§STOP§\n'); });
    const t = cheerio.load((b.html() || '').replace(/&nbsp;/g, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|h\d|li)>/gi, '\n')).text();
    const lines = t.split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const title = lines.shift() || '';
    const out: string[] = [];
    for (const l of lines) { if (l === '§STOP§' || STOP.some(r => r.test(l))) break; out.push(l); }
    return { judul: title, hasil: out.join('\n') };
}

const num = (req: any, n: string, min: number, max: number) => {
    const v = parseInt(q(req, n) || '', 10);
    if (!v || v < min || v > max) throw bad(`Parameter '${n}' wajib diisi (angka ${min}-${max})`);
    return v;
};
const str = (req: any, n: string) => { const v = (q(req, n) || '').trim(); if (!v) throw bad(`Parameter '${n}' wajib diisi`); return v; };
const tgl = (req: any, s = '') => ({ d: num(req, 'tanggal' + s, 1, 31), m: num(req, 'bulan' + s, 1, 12), y: num(req, 'tahun' + s, 1900, 2100) });

function run(path: string, method: 'get' | 'post', build: (req: any) => Record<string, any>): Handler {
    return wrap(async (req, res) => {
        const data = build(req);
        const r = extract(await fetchPage(path, method, data));
        if (!r.hasil || r.hasil.length < 15) throw bad('Data tidak ditemukan, periksa kembali parameter');
        return ok(res, { ...r, sumber: 'primbon.com' });
    });
}
const tanggalOnly = (path: string, submit = 'submit', method: 'get' | 'post' = 'post') =>
    run(path, method, req => { const t = tgl(req); return { tgl: t.d, bln: t.m, thn: t.y, [submit]: ' Submit! ' }; });
const namaTanggal = (path: string, keys: [string, string, string, string], submit = 'submit') =>
    run(path, 'post', req => { const n = str(req, 'nama'); const t = tgl(req); return { [keys[0]]: n, [keys[1]]: t.d, [keys[2]]: t.m, [keys[3]]: t.y, [submit]: ' Submit! ' }; });
const pasangan = (path: string, short: boolean) => run(path, 'post', req => {
    const a = tgl(req, '1'), b = tgl(req, '2');
    const [d, m, y] = short ? ['tgl', 'bln', 'thn'] : ['tanggal', 'bulan', 'tahun'];
    return { nama1: str(req, 'nama1'), [d + 1]: a.d, [m + 1]: a.m, [y + 1]: a.y, nama2: str(req, 'nama2'), [d + 2]: b.d, [m + 2]: b.m, [y + 2]: b.y, submit: '  CEK' };
});

const artimimpi: Handler = wrap(async (req, res) => {
    const mimpi = str(req, 'mimpi');
    const html = await fetchPage('tafsir_mimpi.php', 'get', { mimpi, submit: ' Submit! ' });
    const $ = cheerio.load(html);
    const hasil = $('.tm-result-card').map((_, el) => ({
        mimpi: $(el).find('.tm-result-title').text().trim(),
        arti: $(el).find('.tm-result-meaning').text().trim(),
        relevansi: $(el).find('.tm-score').text().trim()
    })).get().filter(x => x.mimpi);
    if (!hasil.length) throw bad('Tafsir mimpi tidak ditemukan');
    return ok(res, { pencarian: mimpi, total: hasil.length, hasil, sumber: 'primbon.com' });
});

export const primbonRoutes: Record<string, Handler> = {
    arahrejeki: tanggalOnly('primbon_arah_rejeki.php'),
    artitarot: tanggalOnly('arti_kartu_tarot.php', 'kirim'),
    cekpenyakit: run('cek_potensi_penyakit.php', 'post', req => { const t = tgl(req); return { tanggal: t.d, bulan: t.m, tahun: t.y, hitung: ' Submit! ' }; }),
    harinaas: tanggalOnly('primbon_hari_naas.php'),
    harisangar: tanggalOnly('hari_sangar_taliwangke.php', 'kirim'),
    nagahari: tanggalOnly('rahasia_naga_hari.php'),
    pekerjaanwetonlahir: tanggalOnly('pekerjaan_weton_lahir.php'),
    rejekiweton: tanggalOnly('rejeki_hoki_weton.php'),
    tanggaljadianpernikahan: tanggalOnly('tanggal_jadian_pernikahan.php', 'proses', 'get'),
    wetonjawa: tanggalOnly('weton_jawa.php'),
    artimimpi,
    artinama: run('arti_nama.php', 'get', req => ({ nama1: str(req, 'nama'), proses: ' Submit! ' })),
    kecocokannama: namaTanggal('kecocokan_nama.php', ['nama', 'tgl', 'bln', 'thn'], 'kirim'),
    kecocokanpasangan: run('kecocokan_nama_pasangan.php', 'get', req => ({ nama1: str(req, 'cowo'), nama2: str(req, 'cewe'), proses: 'CEK' })),
    nomerhoki: run('nomor_hoki.php', 'post', req => { const n = str(req, 'nomer').replace(/\D/g, ''); if (n.length < 6) throw bad("Parameter 'nomer' tidak valid"); return { nomer: n, submit: ' Submit! ' }; }),
    potensikeberuntungan: namaTanggal('potensi_keberuntungan.php', ['nama', 'tanggal', 'bulan', 'tahun']),
    sifatkarakter: namaTanggal('sifat_karakter_tanggal_lahir.php', ['nama', 'tanggal', 'bulan', 'tahun']),
    ramalancinta: pasangan('ramalan_cinta.php', false),
    ramalanjodoh: pasangan('ramalan_jodoh.php', true),
    suamiistri: pasangan('suami_istri.php', true)
};
