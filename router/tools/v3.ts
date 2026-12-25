/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint Tools V3 — padanan plugin bot WhatsApp dari tools.zip (versi Rust), dijadikan REST API.
 * Semua request diproses lewat server Ayaka sendiri (base URL ayakasync.biz.id + API key amk_ milik user).
 * Endpoint lama (V1 / V2) TIDAK diubah: semua nama di file ini memakai akhiran "-v3".
 * Plan per endpoint ada di TOOLS_V3_PLANS (FREE / PRO / MAX / ULTIMATE), dicek di api/v1.js.
 */
import axios from 'axios';
import crypto from 'crypto';
import dns from 'dns/promises';
import net from 'net';
import sharp from 'sharp';
import * as cheerio from 'cheerio';
import { Request, Response } from '../_types';
import { CREATOR, CHANNEL, UA, ok, q, wrap, bad, Handler, getBuffer, sendImage, proxy, svgToPng, esc, wrapLines, toDataUri } from '../_ayaka';
import { STYLE_FONTS } from './_styleteks_v3';
import { convertRoutes } from './freeconvert';

const need = (req: Request, ...n: string[]) => { const v = q(req, ...n); if (!v) throw bad(`Parameter '${n[0]}' wajib diisi`); return v; };
const toUrl = (v: string) => (/^https?:\/\//i.test(v) ? v : 'https://' + v);
const needUrl = (req: Request, ...n: string[]) => {
    const v = toUrl(need(req, ...(n.length ? n : ['url'])));
    try { new URL(v); } catch { throw bad(`Parameter '${n[0] || 'url'}' bukan URL yang valid`); }
    return v;
};
const isTrue = (v: string) => /^(1|true|ya|yes|on)$/i.test(v);
const rupiah = (n: number) => 'Rp ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const ribuan = (n: number) => Math.floor(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// Gambar/file dari ?url= atau POST JSON { image: "<base64 / data URL>" }
async function loadBuf(req: Request, names = ['url', 'image', 'img'], max = 15 * 1024 * 1024) {
    const raw = q(req, ...names);
    if (!raw) throw bad(`Parameter '${names[0]}' (link file) wajib diisi`);
    if (/^https?:\/\//i.test(raw)) return getBuffer(raw, {}, max);
    const buf = Buffer.from(raw.replace(/^data:[^;]+;base64,/, ''), 'base64');
    if (buf.length < 100) throw bad(`Parameter '${names[0]}' harus link (http/https) atau base64`);
    return buf;
}

// Tolak alamat lokal / jaringan internal (anti-SSRF)
async function assertPublic(u: string) {
    const host = new URL(u).hostname.replace(/^\[|\]$/g, '');
    if (/^(localhost|.*\.local|.*\.internal)$/i.test(host)) throw bad('URL lokal / internal tidak diizinkan');
    const ips = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true }).catch(() => { throw bad('Domain tidak ditemukan'); })).map(a => a.address);
    for (const ip of ips) {
        if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(ip) || /^(::1|::|fc|fd|fe80)/i.test(ip)) throw bad('URL lokal / internal tidak diizinkan');
    }
}
const isImageBuf = (b: Buffer) => b.length > 8 && ((b[0] === 0x89 && b[1] === 0x50) || (b[0] === 0xff && b[1] === 0xd8) || b.slice(0, 4).toString() === 'RIFF' || b.slice(0, 3).toString() === 'GIF');

// =====================================================================
// FREE
// =====================================================================

// readmore: "teks awal|teks rahasia" -> teks dengan 4001 karakter LRM (efek "Baca selengkapnya" WhatsApp)
const readmore: Handler = wrap(async (req, res) => {
    let awal = q(req, 'awal', 'left'), akhir = q(req, 'akhir', 'right');
    if (!awal && !akhir) {
        const t = need(req, 'text', 'q');
        [awal, akhir] = [t.split('|')[0] || '', t.split('|')[1] || ''];
    }
    if ((awal + akhir).length > 5000) throw bad('Teks maksimal 5000 karakter');
    return ok(res, { awal, akhir, text: awal + '\u200e'.repeat(4001) + akhir, lrm: 4001 }, 'Teks readmore berhasil dibuat');
});

// styleteks: 14 gaya font + strike / underline / slash
const gores = (t: string, mark: string) => [...t].map(c => c + mark).join('') + mark;
const applyMap = (t: string, m: Record<string, string>) => [...t].map(c => m[c] || c).join('');
function styleOf(name: string, t: string) {
    const n = name.toLowerCase().replace(/[-_]+/g, ' ').trim();
    for (const [k, m] of Object.entries(STYLE_FONTS)) if (k.toLowerCase() === n) return applyMap(t, m);
    if (/^strike( through)?$/.test(n)) return gores(t, '\u0336');
    if (n === 'underline') return gores(t, '\u0332');
    if (/^slash( through)?$/.test(n)) return gores(t, '\u0337');
    return null;
}
const STYLE_NAMES = [...Object.keys(STYLE_FONTS), 'Strike Through', 'Underline', 'Slash Through'];
const styleteks: Handler = wrap(async (req, res) => {
    const text = need(req, 'text', 'q');
    if (text.length > 1000) throw bad('Teks maksimal 1000 karakter');
    const style = q(req, 'style', 'gaya');
    if (style) {
        const r = styleOf(style, text);
        if (r === null) throw bad(`Gaya '${style}' tidak ada. Pilihan: ${STYLE_NAMES.join(', ')}`);
        return ok(res, { text, style, result: r }, 'Teks berhasil diubah');
    }
    return ok(res, { text, total: STYLE_NAMES.length, styles: STYLE_NAMES.map(n => ({ style: n, result: styleOf(n, text) })) }, 'Semua gaya teks');
});

// cjstoesm & esmtocjs
function cjsToEsm(src: string) {
    let s = src;
    s = s.replace(/\b(?:const|let|var)\s*\{([^}]*)\}\s*=\s*require\s*\(\s*['"]([^'"]+)['"]\s*\)\s*(?:\.\s*([A-Za-z_$][\w$]*))?\s*;?/g, (_m, names, mod, prop) =>
        prop ? `import { ${prop} as __${prop} } from '${mod}';\nconst {${names}} = __${prop};`
            : `import { ${names.split(',').map((x: string) => x.trim()).filter(Boolean).map((x: string) => x.replace(/^([\w$]+)\s*:\s*([\w$]+)$/, '$1 as $2')).join(', ')} } from '${mod}';`);
    s = s.replace(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*require\s*\(\s*['"]([^'"]+)['"]\s*\)\s*\.\s*([A-Za-z_$][\w$]*)\s*;?/g, (_m, name, mod, prop) =>
        prop === 'default' ? `import ${name} from '${mod}';` : `import { ${prop === name ? name : `${prop} as ${name}`} } from '${mod}';`);
    s = s.replace(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*require\s*\(\s*['"]([^'"]+)['"]\s*\)\s*;?/g, `import $1 from '$2';`);
    s = s.replace(/^(\s*)require\s*\(\s*['"]([^'"]+)['"]\s*\)\s*;?/gm, `$1import '$2';`);
    s = s.replace(/\bmodule\.exports\s*=\s*\{([^{}]*)\}\s*;?/g, (_m, body) => {
        const parts = body.split(',').map((x: string) => x.trim()).filter(Boolean);
        if (parts.every((p: string) => /^[\w$]+(\s*:\s*[\w$]+)?$/.test(p))) return `export { ${parts.map((p: string) => p.replace(/^([\w$]+)\s*:\s*([\w$]+)$/, '$2 as $1')).join(', ')} };`;
        return `export default {${body}};`;
    });
    s = s.replace(/\bmodule\.exports\s*=\s*/g, 'export default ');
    s = s.replace(/\b(?:module\.)?exports\.([A-Za-z_$][\w$]*)\s*=\s*(async\s+)?function\b\s*([\w$]*)\s*\(/g, (_m, n, a) => `export ${a || ''}function ${n}(`);
    s = s.replace(/\b(?:module\.)?exports\.([A-Za-z_$][\w$]*)\s*=\s*\1\s*;?/g, 'export { $1 };');
    s = s.replace(/\b(?:module\.)?exports\.([A-Za-z_$][\w$]*)\s*=\s*/g, 'export const $1 = ');
    s = s.replace(/^\s*['"]use strict['"];?\s*\n?/m, '');
    return s;
}
function esmToCjs(src: string) {
    let s = src;
    const tail: string[] = [];
    const named = (list: string) => list.split(',').map(x => x.trim()).filter(Boolean).map(x => x.replace(/^([\w$]+)\s+as\s+([\w$]+)$/, '$1: $2')).join(', ');
    s = s.replace(/^\s*import\s+([\w$]+)\s*,\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]\s*;?/gm, (_m, d, l, m) => `const ${d} = require('${m}');\nconst { ${named(l)} } = ${d};`);
    s = s.replace(/^\s*import\s+\*\s+as\s+([\w$]+)\s+from\s*['"]([^'"]+)['"]\s*;?/gm, `const $1 = require('$2');`);
    s = s.replace(/^\s*import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]\s*;?/gm, (_m, l, m) => `const { ${named(l)} } = require('${m}');`);
    s = s.replace(/^\s*import\s+([\w$]+)\s+from\s*['"]([^'"]+)['"]\s*;?/gm, `const $1 = require('$2');`);
    s = s.replace(/^\s*import\s*['"]([^'"]+)['"]\s*;?/gm, `require('$1');`);
    s = s.replace(/\bimport\s*\(\s*(['"][^'"]+['"])\s*\)/g, 'Promise.resolve().then(() => require($1))');
    s = s.replace(/^(\s*)export\s+default\s+(async\s+)?function\s*([\w$]*)\s*\(/gm, (_m, sp, a, n) => `${sp}module.exports = ${a || ''}function ${n}(`);
    s = s.replace(/^(\s*)export\s+default\s+class\b/gm, '$1module.exports = class');
    s = s.replace(/^(\s*)export\s+default\s+/gm, '$1module.exports = ');
    s = s.replace(/^(\s*)export\s+((?:async\s+)?function\*?|class)\s+([\w$]+)/gm, (_m, sp, kw, n) => { tail.push(`module.exports.${n} = ${n};`); return `${sp}${kw} ${n}`; });
    s = s.replace(/^(\s*)export\s+(const|let|var)\s+([\w$]+)/gm, (_m, sp, kw, n) => { tail.push(`module.exports.${n} = ${n};`); return `${sp}${kw} ${n}`; });
    s = s.replace(/^\s*export\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]\s*;?/gm, (_m, l, m) => `Object.assign(module.exports, (({ ${named(l)} }) => ({ ${l.split(',').map((x: string) => x.trim()).filter(Boolean).map((x: string) => x.split(/\s+as\s+/).pop()).join(', ')} }))(require('${m}')));`);
    s = s.replace(/^\s*export\s*\{([^}]*)\}\s*;?/gm, (_m, l) => `Object.assign(module.exports, { ${l.split(',').map((x: string) => x.trim()).filter(Boolean).map((x: string) => { const [a, b] = x.split(/\s+as\s+/); return b ? `${b === 'default' ? 'default' : b}: ${a}` : a; }).join(', ')} });`);
    if (tail.length) s = s.replace(/\s*$/, '\n\n' + tail.join('\n') + '\n');
    return s;
}
const codeIn = (req: Request) => { const c = need(req, 'code', 'text', 'q'); if (c.length > 100000) throw bad('Kode maksimal 100.000 karakter'); return c; };
const cjstoesm: Handler = wrap(async (req, res) => { const code = codeIn(req); return ok(res, { from: 'commonjs', to: 'esm', result: cjsToEsm(code) }, 'Berhasil convert CommonJS ke ESM'); });
const esmtocjs: Handler = wrap(async (req, res) => { const code = codeIn(req); return ok(res, { from: 'esm', to: 'commonjs', result: esmToCjs(code) }, 'Berhasil convert ESM ke CommonJS'); });

// kalkulator MBG (Makan Bergizi Gratis)
const MBG_PER_HARI = 319_600_000_000, HARGA_PORSI = 15_000, UMR_DKI = 5_400_000, UMR_JATENG = 2_040_000, GURU_HONORER = 300_000;
const PEMAIN: [string, number][] = [
    ['Cristiano Ronaldo (Al Nassr)', 4_500_000_000_000], ['Lionel Messi (Inter Miami)', 2_100_000_000_000], ['Karim Benzema (Al-Ittihad)', 1_700_000_000_000],
    ['Kylian Mbappé (Real Madrid)', 1_500_000_000_000], ['Erling Haaland (Man City)', 1_300_000_000_000], ['Vinícius Jr. (Real Madrid)', 960_000_000_000],
    ['Mohamed Salah (Liverpool)', 880_000_000_000], ['Sadio Mané (Al Nassr)', 864_000_000_000], ['Jude Bellingham (Real Madrid)', 704_000_000_000], ['Lamine Yamal (Barcelona)', 688_000_000_000],
];
const kalkulatormbg: Handler = wrap(async (req, res) => {
    const uang = Number(need(req, 'uang', 'nominal', 'q').replace(/\D/g, ''));
    if (!uang || !Number.isFinite(uang)) throw bad('Masukkan nominal uang yang valid (angka saja), contoh: 1000000000');
    const h = uang / MBG_PER_HARI;
    return ok(res, {
        uang, uang_format: rupiah(uang),
        durasi_mbg: { tahun: Math.floor(h / 365), bulan: Math.floor((h % 365) / 30), hari: Math.floor(h % 30), jam: Math.floor((h % 1) * 24), menit: Math.floor(((h * 24) % 1) * 60), detik: Number((((h * 1440) % 1) * 60).toFixed(2)) },
        pengeluaran_mbg_per_hari: rupiah(MBG_PER_HARI),
        porsi: Math.floor(uang / HARGA_PORSI), harga_porsi: rupiah(HARGA_PORSI),
        perbandingan: { umr_dki_persen: Number((uang / UMR_DKI * 100).toFixed(1)), umr_jateng_persen: Number((uang / UMR_JATENG * 100).toFixed(1)), gaji_guru_honorer_bulan: Number((uang / GURU_HONORER).toFixed(1)) },
        gaji_pemain: PEMAIN.map(([nama, gaji]) => ({ nama, gaji_tahunan: rupiah(gaji), persen: Number((uang / gaji * 100).toFixed(4)) })),
    }, 'Kalkulator MBG');
});

// hitung win rate MLBB (dihitung lokal)
const hitungwrmlbb: Handler = wrap(async (req, res) => {
    const total = Number(need(req, 'total', 'match', 'total_match'));
    const wr = Number(need(req, 'wr', 'wr_sekarang'));
    const target = Number(need(req, 'target', 'wr_target'));
    if (![total, wr, target].every(Number.isFinite) || total <= 0 || wr < 0 || wr > 100 || target <= 0 || target >= 100) throw bad('Isi total (>0), wr (0-100) dan target (0-99.9), contoh: ?total=4242&wr=22&target=88');
    if (target <= wr) return ok(res, { total_match: total, wr_sekarang: wr, wr_target: target, win_dibutuhkan: 0, pesan: `Win rate kamu (${wr}%) sudah mencapai target ${target}%` }, 'Hitung win rate MLBB');
    const win = Math.ceil((total * (target - wr)) / (100 - target) - 1e-9);
    return ok(res, {
        total_match: total, wr_sekarang: wr, wr_target: target, win_sekarang: Math.round(total * wr / 100),
        win_dibutuhkan: win, total_match_setelah: total + win,
        pesan: `Kamu butuh sekitar ${ribuan(win)} win tanpa lose untuk mencapai win rate ${target}%`,
    }, 'Hitung win rate MLBB');
});

// NIK parser (lokal, tanpa API pihak ketiga)
const PROVINSI: Record<number, string> = {
    11: 'Aceh', 12: 'Sumatera Utara', 13: 'Sumatera Barat', 14: 'Riau', 15: 'Jambi', 16: 'Sumatera Selatan', 17: 'Bengkulu', 18: 'Lampung', 19: 'Kepulauan Bangka Belitung', 21: 'Kepulauan Riau',
    31: 'DKI Jakarta', 32: 'Jawa Barat', 33: 'Jawa Tengah', 34: 'DI Yogyakarta', 35: 'Jawa Timur', 36: 'Banten', 51: 'Bali', 52: 'Nusa Tenggara Barat', 53: 'Nusa Tenggara Timur',
    61: 'Kalimantan Barat', 62: 'Kalimantan Tengah', 63: 'Kalimantan Selatan', 64: 'Kalimantan Timur', 65: 'Kalimantan Utara', 71: 'Sulawesi Utara', 72: 'Sulawesi Tengah', 73: 'Sulawesi Selatan',
    74: 'Sulawesi Tenggara', 75: 'Gorontalo', 76: 'Sulawesi Barat', 81: 'Maluku', 82: 'Maluku Utara', 91: 'Papua', 92: 'Papua Barat', 93: 'Papua Selatan', 94: 'Papua Tengah', 95: 'Papua Pegunungan', 96: 'Papua Barat Daya',
};
const nikparser: Handler = wrap(async (req, res) => {
    const nik = need(req, 'nik', 'q').replace(/\D/g, '');
    if (nik.length !== 16) throw bad('NIK harus 16 digit angka');
    const prov = Number(nik.slice(0, 2)), kab = nik.slice(2, 4), kec = nik.slice(4, 6);
    let dd = Number(nik.slice(6, 8)); const mm = Number(nik.slice(8, 10)), yy = Number(nik.slice(10, 12));
    const gender = dd > 40 ? 'wanita' : 'pria'; if (dd > 40) dd -= 40;
    const nowYY = new Date().getFullYear() % 100;
    const year = (yy > nowYY ? 1900 : 2000) + yy;
    const d = new Date(Date.UTC(year, mm - 1, dd));
    const validDate = mm >= 1 && mm <= 12 && dd >= 1 && d.getUTCDate() === dd && d.getUTCMonth() === mm - 1;
    const now = new Date();
    let umur = now.getFullYear() - year; if (now.getMonth() + 1 < mm || (now.getMonth() + 1 === mm && now.getDate() < dd)) umur--;
    const valid = !!PROVINSI[prov] && validDate && nik.slice(12) !== '0000';
    return ok(res, {
        nik, valid,
        provinsi: { kode: String(prov), nama: PROVINSI[prov] || '-' },
        kabupaten_kota: { kode: nik.slice(0, 4), urutan: kab, jenis: Number(kab) >= 71 ? 'Kota' : 'Kabupaten' },
        kecamatan: { kode: nik.slice(0, 6), urutan: kec },
        jenis_kelamin: gender,
        lahir: validDate ? { tanggal: `${year}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`, teks: `${HARI[d.getUTCDay()]}, ${dd} ${BULAN[mm - 1]} ${year}`, umur } : null,
        kode_unik: nik.slice(12),
        catatan: 'Hasil dari pola NIK (Permendagri), bukan data kependudukan resmi Dukcapil',
    }, valid ? 'NIK valid sesuai format' : 'Format NIK tidak valid');
});

// IP lookup (ipwho.is)
const ipwho: Handler = wrap(async (req, res) => {
    const ip = q(req, 'ip', 'q');
    if (ip && !net.isIP(ip) && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(ip)) throw bad('Isi IP (IPv4/IPv6) atau domain yang valid');
    let target = ip;
    if (ip && !net.isIP(ip)) target = (await dns.lookup(ip).catch(() => { throw bad('Domain tidak ditemukan'); })).address;
    const { data } = await axios.get(`https://ipwho.is/${encodeURIComponent(target || '')}`, { timeout: 15000, headers: { 'User-Agent': UA } });
    if (!data?.success) throw bad(data?.message || 'IP tidak ditemukan');
    return ok(res, {
        ip: data.ip, input: ip || null, type: data.type, benua: data.continent, negara: data.country, kode_negara: data.country_code, bendera: data.flag?.emoji || null,
        wilayah: data.region, kota: data.city, kode_pos: data.postal || null, latitude: data.latitude, longitude: data.longitude,
        maps: `https://www.google.com/maps?q=${data.latitude},${data.longitude}`, kode_telepon: data.calling_code ? '+' + data.calling_code : null,
        isp: data.connection?.isp || null, org: data.connection?.org || null, asn: data.connection?.asn || null, domain: data.connection?.domain || null,
        zona_waktu: data.timezone?.id || null, utc: data.timezone?.utc || null,
    }, 'Info IP');
});

// DNS lookup (resolver Node.js di server Ayaka)
const lookup: Handler = wrap(async (req, res) => {
    const domain = need(req, 'domain', 'q', 'url').replace(/^(https?:\/\/)?(www\.)?/i, '').split(/[/?#]/)[0].toLowerCase();
    if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/i.test(domain)) throw bad('Domain tidak valid, contoh: google.com');
    // DNS-over-HTTPS (Cloudflare, cadangan Google) supaya hasil lengkap di semua server
    const TYPES = ['A', 'AAAA', 'CNAME', 'MX', 'NS', 'TXT', 'SOA', 'CAA'];
    const doh = (t: string) => axios.get(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${t}`, { timeout: 10000, headers: { Accept: 'application/dns-json' } })
        .catch(() => axios.get(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${t}`, { timeout: 10000 }));
    const ans = await Promise.all(TYPES.map(t => doh(t)
        .then(r => (r.data?.Answer || []).filter((x: any) => x.type === ({ A: 1, AAAA: 28, CNAME: 5, MX: 15, NS: 2, TXT: 16, SOA: 6, CAA: 257 } as any)[t]).map((x: any) => String(x.data))).catch(() => [] as string[])));
    const R: Record<string, string[]> = Object.fromEntries(TYPES.map((t, i) => [t, ans[i]]));
    if (!R.A.length && !R.AAAA.length && !R.NS.length && !R.CNAME.length && !R.SOA.length) throw bad(`Domain ${domain} tidak punya record DNS`);
    const strip = (v: string) => v.replace(/\.$/, '');
    const soa = R.SOA[0]?.split(' ');
    return ok(res, {
        domain, A: R.A, AAAA: R.AAAA, CNAME: R.CNAME.map(strip),
        MX: R.MX.map(m => { const [p, e] = m.split(' '); return { priority: Number(p), exchange: strip(e || '') }; }).sort((x, y) => x.priority - y.priority),
        NS: R.NS.map(strip), TXT: R.TXT.map(t => t.replace(/^"|"$/g, '').replace(/"\s*"/g, '')),
        SOA: soa ? { nsname: strip(soa[0]), hostmaster: strip(soa[1]), serial: Number(soa[2]), refresh: Number(soa[3]), retry: Number(soa[4]), expire: Number(soa[5]), minttl: Number(soa[6]) } : null,
        CAA: R.CAA,
    }, `DNS lookup ${domain}`);
});

// Pastebin raw
const getpaste: Handler = wrap(async (req, res) => {
    const raw = need(req, 'url', 'id', 'q');
    const id = (raw.match(/pastebin\.com\/(?:raw\/|dl\/)?([a-zA-Z0-9]+)/)?.[1]) || raw;
    if (!/^[a-zA-Z0-9]{4,16}$/.test(id)) throw bad('Link / ID Pastebin tidak valid, contoh: https://pastebin.com/Gu8RZaqv');
    const r = await axios.get(`https://pastebin.com/raw/${id}`, { timeout: 15000, headers: { 'User-Agent': UA }, responseType: 'text', validateStatus: () => true, transformResponse: x => x });
    if (r.status === 404) throw bad('Paste tidak ditemukan / private');
    if (r.status >= 400) throw new Error(`Pastebin membalas HTTP ${r.status}`);
    const content = String(r.data);
    return ok(res, { id, url: `https://pastebin.com/${id}`, raw_url: `https://pastebin.com/raw/${id}`, length: content.length, lines: content.split('\n').length, content }, 'Isi paste');
});

// QR code (teks -> PNG)
const hex6 = (v: string, d: string) => { const h = (v || d).replace('#', ''); if (!/^[0-9a-f]{6}$/i.test(h)) throw bad('Warna harus HEX 6 digit, contoh: 000000'); return h; };
async function qrPng(text: string, size: number, color = '000000', bg = 'ffffff', ecc = 'M') {
    const r = await axios.get(`https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=2&qzone=2&format=png&ecc=${ecc}&color=${color}&bgcolor=${bg}&data=${encodeURIComponent(text)}`, { responseType: 'arraybuffer', timeout: 15000 });
    return Buffer.from(r.data);
}
const txt2qr: Handler = wrap(async (req, res) => {
    const text = need(req, 'text', 'q', 'data');
    if (text.length > 1500) throw bad('Teks QR maksimal 1500 karakter');
    const size = Math.min(Math.max(parseInt(q(req, 'size') || '512', 10) || 512, 100), 1000);
    return sendImage(res, await qrPng(text, size), 'image/png');
});

// Cek ID & info saluran WhatsApp
const cekidch: Handler = wrap(async (req, res) => {
    const url = need(req, 'url', 'link', 'q');
    const id = url.match(/(?:whatsapp\.com|wa\.me)\/channel\/([A-Za-z0-9]+)/)?.[1];
    if (!id) throw bad('Link saluran tidak valid, contoh: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o');
    const r = await axios.get(`https://www.whatsapp.com/channel/${id}`, { timeout: 15000, headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' }, maxRedirects: 5, validateStatus: () => true });
    const $ = cheerio.load(String(r.data || ''));
    const meta = (k: string) => $(`meta[property="${k}"]`).attr('content') || $(`meta[name="${k}"]`).attr('content') || '';
    const title = meta('og:title'), desc = meta('og:description'), img = meta('og:image');
    if (!title || /^WhatsApp/i.test(title) && !desc) throw bad('Saluran tidak ditemukan atau sudah dihapus');
    const subs = desc.match(/([\d.,]+\s*[KMB]?)\s*(followers|pengikut)/i)?.[1] || null;
    const toNum = (s: string | null) => { if (!s) return null; const m = s.replace(/,/g, '').match(/([\d.]+)\s*([KMB]?)/i); if (!m) return null; return Math.round(Number(m[1]) * ({ K: 1e3, M: 1e6, B: 1e9 } as any)[m[2].toUpperCase()] || Number(m[1])); };
    const descMeta = meta('description');
    const deskripsi = descMeta.replace(/^Follow\s.*?'s WhatsApp Channel\.\s*/s, '').trim() || (desc && !/followers/i.test(desc) ? desc : '') || null;
    return ok(res, {
        id, nama: title.replace(/^Follow\s+/, ''), pengikut: subs, pengikut_angka: toNum(subs), deskripsi,
        foto: img && !/^https:\/\/mmg\.whatsapp\.net\/?$/.test(img) ? proxy(req, img) : null, link: `https://whatsapp.com/channel/${id}`,
        catatan: 'Jumlah pengikut & newsletter JID (…@newsletter) hanya tampil jika disediakan halaman web WhatsApp',
    }, 'Info saluran WhatsApp');
});

// Emoji -> gambar (Apple / Google / Twitter / Facebook / Noto)
const EMOJI_STYLES = ['apple', 'google', 'twitter', 'facebook', 'noto'];
const cps = (e: string, keepFe0f: boolean) => [...e].map(c => c.codePointAt(0)!.toString(16)).filter(h => keepFe0f || h !== 'fe0f');
const firstEmoji = (s: string) => (s.match(/\p{Extended_Pictographic}(\uFE0F|\p{Emoji_Modifier})*(\u200d\p{Extended_Pictographic}(\uFE0F|\p{Emoji_Modifier})*)*|[\u{1F1E6}-\u{1F1FF}]{2}/u) || [])[0];
async function emojiImage(e: string, style: string) {
    const tries: string[] = [];
    for (const keep of [true, false]) {
        const code = cps(e, keep).join('-');
        if (style === 'noto') tries.push(`https://fonts.gstatic.com/s/e/notoemoji/latest/${cps(e, false).join('_')}/512.png`);
        else tries.push(`https://cdn.jsdelivr.net/npm/emoji-datasource-${style}@15.1.2/img/${style}/64/${code}.png`);
    }
    for (const u of [...new Set(tries)]) {
        const r = await axios.get(u, { responseType: 'arraybuffer', timeout: 15000, validateStatus: () => true });
        if (r.status === 200 && r.data?.byteLength > 100) return { url: u, buf: Buffer.from(r.data) };
    }
    return null;
}
const emojitoimage: Handler = wrap(async (req, res) => {
    const e = firstEmoji(need(req, 'emoji', 'q', 'text'));
    if (!e) throw bad('Isi satu emoji, contoh: ?emoji=😳');
    const style = (q(req, 'style') || 'apple').toLowerCase();
    if (!EMOJI_STYLES.includes(style)) throw bad(`Style tidak ada. Pilihan: ${EMOJI_STYLES.join(', ')}`);
    const r = await emojiImage(e, style);
    if (!r) throw bad(`Emoji ${e} belum tersedia untuk style ${style}`);
    const size = Math.min(Math.max(parseInt(q(req, 'size') || '512', 10) || 512, 64), 1024);
    const out = await sharp(r.buf).resize(size, size, { kernel: 'lanczos3', fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    if (isTrue(q(req, 'json'))) return ok(res, { emoji: e, style, size, image: 'data:image/png;base64,' + out.toString('base64') }, 'Emoji berhasil dibuat');
    return sendImage(res, out, 'image/png');
});

// Screenshot website (thum.io) — desktop / mobile / full page
const ssweb: Handler = wrap(async (req, res) => {
    const url = needUrl(req, 'url');
    await assertPublic(url);
    const mode = (q(req, 'mode', 'device') || 'desktop').toLowerCase();
    const full = isTrue(q(req, 'full', 'fullpage'));
    const mobile = /^(mobile|hp|phone)$/.test(mode);
    const opts = mobile ? 'width/720/crop/1280/viewportWidth/390' : 'width/1280/crop/720/viewportWidth/1366';
    const path = (full ? opts.replace(/\/crop\/\d+/, '') + '/fullpage' : opts) + '/noanimate';
    const r = await axios.get(`https://image.thum.io/get/${path}/${url}`, { responseType: 'arraybuffer', timeout: 45000, headers: { 'User-Agent': UA }, validateStatus: () => true });
    const buf = Buffer.from(r.data || []);
    if (r.status >= 400 || !isImageBuf(buf)) throw new Error('Gagal mengambil screenshot, coba lagi beberapa saat');
    res.set({ 'X-Device': mobile ? 'mobile' : 'desktop', 'X-Fullpage': String(full) });
    return sendImage(res, buf, buf[0] === 0xff ? 'image/jpeg' : 'image/png');
});

// =====================================================================
// PRO (Pro, Enterprise, Max, Ultimate)
// =====================================================================

// QR custom: warna, background, logo di tengah
const qrcustom: Handler = wrap(async (req, res) => {
    const text = need(req, 'text', 'url', 'q', 'data');
    if (text.length > 1200) throw bad('Teks QR maksimal 1200 karakter');
    const size = Math.min(Math.max(parseInt(q(req, 'size') || '512', 10) || 512, 200), 1000);
    const color = hex6(q(req, 'color', 'warna'), '000000'), bg = hex6(q(req, 'bg', 'background'), 'ffffff');
    const logoRaw = q(req, 'logo');
    let img = await qrPng(text, size, color, bg, logoRaw ? 'H' : 'M');
    img = await sharp(img).resize(size, size).png().toBuffer();
    if (logoRaw) {
        const logo = await getBuffer(toUrl(logoRaw), {}, 5 * 1024 * 1024);
        const ls = Math.round(size * 0.22), pad = Math.round(ls * 0.12);
        const inner = await sharp(logo).resize(ls - pad * 2, ls - pad * 2, { fit: 'contain', background: '#' + bg }).png().toBuffer();
        const tile = await sharp({ create: { width: ls, height: ls, channels: 4, background: '#' + bg } }).composite([{ input: inner, top: pad, left: pad }]).png().toBuffer();
        img = await sharp(img).composite([{ input: tile, gravity: 'centre' }]).png().toBuffer();
    }
    return sendImage(res, img, 'image/png');
});

// Gambar kode ala Carbon
const CARBON_THEMES = ['seti', 'dracula', 'monokai', 'night-owl', 'one-dark', 'nord', 'material', 'cobalt', 'synthwave-84', 'shades-of-purple', 'panda-syntax', 'solarized-dark', 'solarized-light', 'vscode', 'a11y-dark', 'blackboard', 'hopscotch', 'lucario', 'oceanic-next', 'one-light', 'paraiso-dark', 'twilight', 'verminal', 'yeti', 'zenburn', '3024-night', 'base16-dark', 'base16-light', 'duotone-dark', 'material'];
const carbon: Handler = wrap(async (req, res) => {
    const code = need(req, 'code', 'text', 'q');
    if (code.length > 6000) throw bad('Kode maksimal 6000 karakter');
    const theme = (q(req, 'theme') || 'seti').toLowerCase();
    if (!CARBON_THEMES.includes(theme)) throw bad(`Theme tidak ada. Pilihan: ${[...new Set(CARBON_THEMES)].join(', ')}`);
    const bg = q(req, 'bg', 'background') || '#1e1e2e';
    const r = await axios.post('https://carbonara.solopov.dev/api/cook', {
        code, theme, backgroundColor: /^#?[0-9a-f]{3,8}$/i.test(bg) ? (bg.startsWith('#') ? bg : '#' + bg) : bg,
        language: q(req, 'lang', 'language') || 'auto', windowTheme: 'none', paddingVertical: '40px', paddingHorizontal: '40px', fontFamily: 'JetBrains Mono', exportSize: '2x', lineNumbers: isTrue(q(req, 'line', 'linenumbers')),
    }, { responseType: 'arraybuffer', timeout: 45000, headers: { 'Content-Type': 'application/json', 'User-Agent': UA }, validateStatus: () => true });
    const buf = Buffer.from(r.data || []);
    if (r.status >= 400 || !isImageBuf(buf)) throw new Error('Gagal membuat gambar kode, coba lagi');
    return sendImage(res, buf, 'image/png');
});

// Emoji -> animasi (Noto Animated Emoji Google)
const emojitoanimasi: Handler = wrap(async (req, res) => {
    const e = firstEmoji(need(req, 'emoji', 'q', 'text'));
    if (!e) throw bad('Isi satu emoji, contoh: ?emoji=😂');
    const code = cps(e, false).join('_');
    const fmt = (q(req, 'format') || 'webp').toLowerCase();
    if (!['webp', 'gif', 'json'].includes(fmt)) throw bad("Format: webp, gif atau json (Lottie)");
    const ext = fmt === 'json' ? 'lottie.json' : fmt === 'gif' ? '512.gif' : '512.webp';
    const r = await axios.get(`https://fonts.gstatic.com/s/e/notoemoji/latest/${code}/${ext}`, { responseType: 'arraybuffer', timeout: 20000, validateStatus: () => true });
    if (r.status !== 200) throw bad(`Emoji ${e} belum punya versi animasi`);
    const buf = Buffer.from(r.data);
    if (fmt === 'json') { res.set({ 'Content-Type': 'application/json', 'X-Creator': CREATOR, 'X-Channel': CHANNEL }); return res.send(buf); }
    return sendImage(res, buf, fmt === 'gif' ? 'image/gif' : 'image/webp');
});

// Quote WhatsApp (gelembung chat) — dirender lokal
const qwa: Handler = wrap(async (req, res) => {
    const text = need(req, 'text', 'q', 'pesan');
    if (text.length > 600) throw bad('Teks maksimal 600 karakter');
    const name = (q(req, 'name', 'nama') || 'AyakaSync').slice(0, 40);
    const num = (q(req, 'number', 'nomor') || '').replace(/\D/g, '');
    const nomor = num ? '+' + num.replace(/^0/, '62').replace(/^(\d{2})(\d{3})(\d{4})(\d+)$/, '$1 $2-$3-$4') : '';
    const time = q(req, 'time', 'jam') || new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Makassar', hour: '2-digit', minute: '2-digit' }).format(new Date()).replace('.', ':');
    const dark = (q(req, 'theme') || 'dark').toLowerCase() !== 'light';
    const avatarRaw = q(req, 'avatar', 'pp');
    const lines = text.split('\n').flatMap(l => wrapLines(l || ' ', 34, 20)).slice(0, 18);
    const W = 720, lh = 40, bubbleH = 70 + lines.length * lh + 40, H = bubbleH + 80;
    let avatar = '';
    if (avatarRaw) { try { avatar = await toDataUri(await getBuffer(toUrl(avatarRaw), {}, 5 * 1024 * 1024), 128); } catch { avatar = ''; } }
    const col = dark ? { bg: '#0b141a', bub: '#202c33', txt: '#e9edef', sub: '#8696a0' } : { bg: '#efeae2', bub: '#ffffff', txt: '#111b21', sub: '#667781' };
    const nameColor = ['#25d366', '#53bdeb', '#ff8a8c', '#ffd279', '#a5b337', '#e542a3'][[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 6];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs><clipPath id="c"><circle cx="64" cy="72" r="32"/></clipPath></defs>
<rect width="100%" height="100%" fill="${col.bg}"/>
${avatar ? `<image href="${avatar}" x="32" y="40" width="64" height="64" clip-path="url(#c)" preserveAspectRatio="xMidYMid slice"/>` : `<circle cx="64" cy="72" r="32" fill="#6b7c85"/><text x="64" y="84" font-size="32" font-weight="700" text-anchor="middle" fill="#fff" font-family="Noto Sans">${esc([...name][0]?.toUpperCase() || 'A')}</text>`}
<path d="M112 40 h-14 l14 16 z" fill="${col.bub}"/>
<rect x="112" y="40" width="${W - 144}" height="${bubbleH}" rx="18" fill="${col.bub}"/>
<text x="136" y="82" font-size="26" font-weight="700" fill="${nameColor}" font-family="Noto Sans">${esc(name)}<tspan dx="14" fill="${col.sub}" font-weight="400" font-size="22">${nomor ? esc(nomor) : ''}</tspan></text>
${lines.map((l, i) => `<text x="136" y="${126 + i * lh}" font-size="28" fill="${col.txt}" font-family="Noto Sans">${esc(l)}</text>`).join('\n')}
<text x="${W - 52}" y="${40 + bubbleH - 18}" font-size="20" text-anchor="end" fill="${col.sub}" font-family="Noto Sans">${esc(time)}</text>
</svg>`;
    return sendImage(res, await svgToPng(svg), 'image/png');
});

// Invoice / nota penjualan — dirender lokal
const invoicemaker: Handler = wrap(async (req, res) => {
    const toko = need(req, 'toko', 'store').slice(0, 40);
    const no = (q(req, 'invoice', 'no') || 'INV' + Date.now().toString().slice(-6)).slice(0, 30);
    const tanggal = (q(req, 'tanggal', 'date') || new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Makassar', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())).slice(0, 30);
    const status = (q(req, 'status') || 'paid').toLowerCase();
    if (!['paid', 'unpaid'].includes(status)) throw bad("Status harus 'paid' atau 'unpaid'");
    const rawItems = need(req, 'items', 'item');
    const items = rawItems.split(',').map(s => s.trim()).filter(Boolean).map(s => {
        const [nama, qty, harga] = s.split(':').map(x => x?.trim());
        const qn = parseInt(String(qty || '1').replace(/x/i, ''), 10), hn = Number(String(harga || '').replace(/\D/g, ''));
        if (!nama || !Number.isFinite(qn) || qn <= 0 || !Number.isFinite(hn) || !harga) throw bad('Format items: Nama:qty:harga dipisah koma, contoh: Nasi Goreng:1x:15000,Es Teh:2x:6000');
        return { nama: nama.slice(0, 40), qty: qn, harga: hn, subtotal: qn * hn };
    });
    if (!items.length || items.length > 15) throw bad('Jumlah item 1 - 15');
    const totalCalc = items.reduce((a, b) => a + b.subtotal, 0);
    const totalRaw = q(req, 'total');
    const total = totalRaw ? Number(totalRaw.replace(/\D/g, '')) : totalCalc;
    if (!Number.isFinite(total) || total < 0) throw bad('Total tidak valid');
    const W = 800, rowH = 52, top = 330, H = top + items.length * rowH + 260;
    const paid = status === 'paid';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="100%" height="100%" fill="#f4f6fb"/>
<rect x="30" y="30" width="${W - 60}" height="${H - 60}" rx="24" fill="#ffffff" stroke="#e3e7ef" stroke-width="2"/>
<rect x="30" y="30" width="${W - 60}" height="150" rx="24" fill="#1f2a44"/><rect x="30" y="150" width="${W - 60}" height="30" fill="#1f2a44"/>
<text x="70" y="100" font-size="40" font-weight="700" fill="#fff" font-family="Noto Sans">${esc(toko)}</text>
<text x="70" y="145" font-size="22" fill="#c5cde0" font-family="Noto Sans">INVOICE #${esc(no)}</text>
<rect x="${W - 250}" y="70" width="180" height="56" rx="28" fill="${paid ? '#16a34a' : '#dc2626'}"/>
<text x="${W - 160}" y="107" font-size="24" font-weight="700" text-anchor="middle" fill="#fff" font-family="Noto Sans">${paid ? 'LUNAS' : 'BELUM LUNAS'}</text>
<text x="70" y="235" font-size="22" fill="#6b7280" font-family="Noto Sans">Tanggal</text><text x="70" y="268" font-size="26" font-weight="700" fill="#111827" font-family="Noto Sans">${esc(tanggal)}</text>
<text x="${W - 70}" y="235" font-size="22" text-anchor="end" fill="#6b7280" font-family="Noto Sans">Jumlah item</text><text x="${W - 70}" y="268" font-size="26" font-weight="700" text-anchor="end" fill="#111827" font-family="Noto Sans">${items.length}</text>
<rect x="60" y="${top - 38}" width="${W - 120}" height="46" rx="10" fill="#eef2ff"/>
<text x="80" y="${top - 7}" font-size="20" font-weight="700" fill="#3730a3" font-family="Noto Sans">ITEM</text>
<text x="440" y="${top - 7}" font-size="20" font-weight="700" text-anchor="middle" fill="#3730a3" font-family="Noto Sans">QTY</text>
<text x="${W - 80}" y="${top - 7}" font-size="20" font-weight="700" text-anchor="end" fill="#3730a3" font-family="Noto Sans">SUBTOTAL</text>
${items.map((it, i) => { const y = top + 40 + i * rowH; return `<text x="80" y="${y}" font-size="24" fill="#111827" font-family="Noto Sans">${esc(it.nama)}</text><text x="80" y="${y + 20}" font-size="16" fill="#9ca3af" font-family="Noto Sans">@ ${rupiah(it.harga)}</text><text x="440" y="${y}" font-size="24" text-anchor="middle" fill="#111827" font-family="Noto Sans">${it.qty}x</text><text x="${W - 80}" y="${y}" font-size="24" text-anchor="end" fill="#111827" font-family="Noto Sans">${rupiah(it.subtotal)}</text>`; }).join('\n')}
<line x1="60" x2="${W - 60}" y1="${top + items.length * rowH + 30}" y2="${top + items.length * rowH + 30}" stroke="#e5e7eb" stroke-width="2" stroke-dasharray="8 6"/>
<text x="80" y="${top + items.length * rowH + 95}" font-size="30" font-weight="700" fill="#111827" font-family="Noto Sans">TOTAL</text>
<text x="${W - 80}" y="${top + items.length * rowH + 95}" font-size="34" font-weight="700" text-anchor="end" fill="#1f2a44" font-family="Noto Sans">${rupiah(total)}</text>
<text x="${W / 2}" y="${H - 70}" font-size="18" text-anchor="middle" fill="#9ca3af" font-family="Noto Sans">Terima kasih sudah berbelanja • dibuat oleh ${CREATOR}</text>
</svg>`;
    if (isTrue(q(req, 'json'))) return ok(res, { toko, invoice: no, tanggal, status, items, total, total_hitung: totalCalc, image: 'data:image/png;base64,' + (await svgToPng(svg)).toString('base64') }, 'Invoice berhasil dibuat');
    return sendImage(res, await svgToPng(svg), 'image/png');
});

// DaFont: cari & download
const dafont: Handler = wrap(async (req, res) => {
    const query = need(req, 'q', 'query', 'text');
    const page = Math.max(1, parseInt(q(req, 'page') || '1', 10) || 1);
    const { data } = await axios.get(`https://www.dafont.com/search.php?q=${encodeURIComponent(query)}&page=${page}`, { timeout: 20000, headers: { 'User-Agent': UA }, responseType: 'text' });
    const $ = cheerio.load(String(data));
    const results: any[] = [];
    $('.lv1left').each((_i, el) => {
        const left = $(el), right = left.next('.lv1right'), info = right.nextAll('.lv2right').first().length ? right.nextAll('.lv2right').first() : left.parent().find('.lv2right').eq(results.length);
        const name = left.clone().children('a').remove().end().text().replace(/\s+by\s*$/i, '').trim() || left.text().split(' by ')[0].trim();
        const author = left.find('a').first().text().trim() || null;
        const dl = left.nextAll('.dlbox').first().find('a.dl').attr('href') || '';
        const slug = dl.match(/f=([\w-]+)/)?.[1] || info.find('a[href*="font-comment.php?file="]').attr('href')?.match(/file=([\w-]+)/)?.[1] || null;
        const downloads = info.find('.light').first().text().trim() || null;
        const license = info.find('a.help').first().text().trim() || null;
        const category = right.find('a').map((_j, a) => $(a).text().trim()).get().filter(Boolean).join(' > ') || null;
        if (name) results.push({ name, author, category, downloads, license, slug, preview: slug ? proxy(req, `https://img.dafont.com/preview.php?text=${encodeURIComponent(name)}&ttf=${slug}0&ext=1&size=57&psize=m&y=58`) : null, download: slug ? `${(req as any).baseUrl || 'https://ayakasync.biz.id/api/v1'}/tools/dafont-download-v3?slug=${slug}` : null });
    });
    const count = Number(($('.dffont2').first().text().match(/([\d,]+)\s+fonts?/)?.[1] || String(results.length)).replace(/,/g, ''));
    if (!results.length) throw bad(`Font '${query}' tidak ditemukan di DaFont`);
    return ok(res, { query, page, count, results: results.slice(0, 20) }, `Hasil DaFont: ${query}`);
});
const dafontDownload: Handler = wrap(async (req, res) => {
    const slug = need(req, 'slug', 'f', 'id').toLowerCase();
    if (!/^[a-z0-9_-]{1,80}$/.test(slug)) throw bad('Slug font tidak valid (lihat field slug di /tools/dafont-v3)');
    const r = await axios.get(`https://dl.dafont.com/dl/?f=${slug}`, { responseType: 'arraybuffer', timeout: 30000, headers: { 'User-Agent': UA }, maxContentLength: 30 * 1024 * 1024, validateStatus: () => true });
    const buf = Buffer.from(r.data || []);
    if (r.status >= 400 || buf.slice(0, 2).toString() !== 'PK') throw bad('Font tidak ditemukan');
    res.set({ 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${slug}.zip"`, 'X-Creator': CREATOR, 'X-Channel': CHANNEL });
    return res.send(buf);
});

// OCR (ekstrak teks dari gambar)
const OCR_LANG: Record<string, string> = { id: 'eng', en: 'eng', eng: 'eng', ar: 'ara', ara: 'ara', jp: 'jpn', ja: 'jpn', jpn: 'jpn', kr: 'kor', ko: 'kor', kor: 'kor', cn: 'chs', zh: 'chs', chs: 'chs', cht: 'cht', ru: 'rus', rus: 'rus', th: 'tha', tha: 'tha', vi: 'vie', vie: 'vie', auto: 'auto' };
const ocr: Handler = wrap(async (req, res) => {
    const buf = await loadBuf(req, ['url', 'image', 'img'], 8 * 1024 * 1024);
    const img = await sharp(buf).rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
    if (img.length > 1024 * 1024) throw bad('Gambar terlalu besar setelah dikompres (maks 1 MB)');
    const lang = OCR_LANG[(q(req, 'lang') || 'id').toLowerCase()] || 'eng';
    const body = new URLSearchParams({ base64Image: 'data:image/jpeg;base64,' + img.toString('base64'), language: lang, OCREngine: lang === 'auto' ? '2' : '2', scale: 'true', isOverlayRequired: 'false' });
    const { data } = await axios.post('https://api.ocr.space/parse/image', body.toString(), { timeout: 45000, headers: { apikey: process.env.OCR_SPACE_KEY || 'helloworld', 'Content-Type': 'application/x-www-form-urlencoded' } });
    if (data?.IsErroredOnProcessing) throw new Error([].concat(data?.ErrorMessage || 'OCR gagal').join(' '));
    const text = (data?.ParsedResults || []).map((p: any) => p.ParsedText || '').join('\n').replace(/\r/g, '').trim();
    return ok(res, { text, length: text.length, lines: text ? text.split('\n').length : 0, lang, empty: !text }, text ? 'Teks berhasil diekstrak' : 'Tidak ada teks terdeteksi di gambar');
});

// Sticker / webp -> PNG
const toimg: Handler = wrap(async (req, res) => {
    const buf = await loadBuf(req, ['url', 'sticker', 'image']);
    const meta = await sharp(buf, { animated: true }).metadata().catch(() => { throw bad('File bukan gambar / sticker yang valid'); });
    const pages = meta.pages || 1;
    const frame = Math.min(Math.max(parseInt(q(req, 'frame') || '0', 10) || 0, 0), pages - 1);
    const out = await sharp(buf, { page: frame }).png().toBuffer();
    res.set({ 'X-Frames': String(pages), 'X-Animated': String(pages > 1) });
    return sendImage(res, out, 'image/png');
});

// Cek phishing (analisis lokal: pola URL, umur domain via RDAP, rantai redirect)
const SUS_TLD = ['zip', 'mov', 'xyz', 'top', 'click', 'icu', 'buzz', 'rest', 'tk', 'ml', 'ga', 'cf', 'gq', 'cyou', 'cfd', 'sbs', 'lol', 'monster', 'live', 'shop', 'quest', 'bond'];
const BRANDS = ['paypal', 'facebook', 'instagram', 'whatsapp', 'google', 'apple', 'microsoft', 'netflix', 'shopee', 'tokopedia', 'dana', 'ovo', 'gopay', 'bca', 'bri', 'bni', 'mandiri', 'telegram', 'tiktok', 'garena', 'mobilelegends', 'mlbb', 'freefire', 'steam', 'binance', 'metamask', 'amazon', 'lazada'];
const SHORTENER = ['bit.ly', 'tinyurl.com', 's.id', 'cutt.ly', 'shorturl.at', 'rb.gy', 't.ly', 'is.gd', 'ow.ly', 'sfl.gl', 'linktr.ee'];
const phishing: Handler = wrap(async (req, res) => {
    const url = needUrl(req, 'url');
    await assertPublic(url);
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    const parts = host.split('.');
    const reg = parts.slice(-2).join('.');
    const flags: { kode: string; info: string; skor: number }[] = [];
    const add = (kode: string, info: string, skor: number) => flags.push({ kode, info, skor });
    if (u.protocol !== 'https:') add('no_https', 'Tidak memakai HTTPS', 15);
    if (net.isIP(host)) add('ip_host', 'Memakai alamat IP, bukan domain', 25);
    if (host.includes('xn--')) add('punycode', 'Domain punycode (bisa meniru huruf domain asli)', 25);
    if (url.includes('@')) add('at_sign', "Ada karakter '@' di URL", 20);
    if (parts.length > 4) add('subdomain', 'Subdomain berlapis', 10);
    if (url.length > 120) add('long_url', 'URL sangat panjang', 5);
    if ((host.match(/-/g) || []).length >= 3) add('hyphen', 'Banyak tanda hubung di domain', 10);
    if (SUS_TLD.includes(parts[parts.length - 1])) add('tld', `TLD .${parts[parts.length - 1]} sering dipakai phishing`, 15);
    if (SHORTENER.includes(reg) || SHORTENER.includes(host)) add('shortener', 'Link pemendek (tujuan asli tersembunyi)', 10);
    const brand = BRANDS.find(b => host.includes(b) && !new RegExp(`(^|\\.)${b}\\.(com|co\\.id|id|net|org|app|me)$`).test(host));
    if (brand) add('brand', `Memakai nama merek '${brand}' di domain yang bukan resmi`, 30);
    if (/(login|signin|verify|verifikasi|secure|account|akun|update|confirm|wallet|claim|klaim|bonus|hadiah|gift|free-?diamond|reward|unlock|suspend)/i.test(u.pathname + u.search + host)) add('keyword', 'Ada kata pancingan (login / verifikasi / hadiah / klaim)', 15);
    // rantai redirect
    const chain: { url: string; status: number }[] = [];
    let cur = url, final = url, title = null as string | null;
    for (let i = 0; i < 6; i++) {
        const r = await axios.get(cur, { maxRedirects: 0, timeout: 12000, headers: { 'User-Agent': UA }, validateStatus: () => true, responseType: 'text', maxContentLength: 2 * 1024 * 1024 }).catch(() => null);
        if (!r) { add('unreachable', 'Website tidak bisa diakses', 5); break; }
        chain.push({ url: cur, status: r.status });
        final = cur;
        if (r.status >= 300 && r.status < 400 && r.headers.location) { cur = new URL(r.headers.location, cur).toString(); await assertPublic(cur).catch(() => { cur = ''; }); if (!cur) break; continue; }
        const html = String(r.data || '');
        title = cheerio.load(html)('title').first().text().trim().slice(0, 150) || null;
        if (/<input[^>]+type=["']?password/i.test(html)) add('password_form', 'Halaman meminta password', 15);
        break;
    }
    if (new URL(final).hostname !== host) add('redirect', `Dialihkan ke domain lain (${new URL(final).hostname})`, 10);
    // umur domain via RDAP
    let created: string | null = null, umurHari: number | null = null;
    if (!net.isIP(host)) {
        const rd = await axios.get(`https://rdap.org/domain/${reg}`, { timeout: 10000, validateStatus: () => true }).catch(() => null);
        const ev = rd?.data?.events?.find((e: any) => e.eventAction === 'registration');
        if (ev?.eventDate) { created = ev.eventDate; umurHari = Math.floor((Date.now() - Date.parse(ev.eventDate)) / 86400000); if (umurHari < 30) add('new_domain', `Domain baru (${umurHari} hari)`, 30); else if (umurHari < 180) add('young_domain', `Domain masih muda (${umurHari} hari)`, 10); }
    }
    const skor = Math.min(100, flags.reduce((a, f) => a + f.skor, 0));
    const level = skor >= 60 ? 'bahaya' : skor >= 30 ? 'mencurigakan' : 'aman';
    return ok(res, { url, domain: host, final_url: final, title, phishing: skor >= 60, level, skor_risiko: skor, domain_dibuat: created, umur_domain_hari: umurHari, temuan: flags, redirect_chain: chain, catatan: 'Analisis otomatis berbasis pola, tetap waspada sebelum memasukkan data pribadi' }, `Hasil cek: ${level}`);
});

// =====================================================================
// MAX (Max, Ultimate)
// =====================================================================

// HD gambar (upscale lanczos + pertajam, diproses sharp di server Ayaka)
const hd: Handler = wrap(async (req, res) => {
    const buf = await loadBuf(req);
    const scale = Math.min(Math.max(parseInt(q(req, 'scale') || '2', 10) || 2, 2), 4);
    const m = await sharp(buf).metadata().catch(() => { throw bad('File bukan gambar yang valid'); });
    const w = m.width || 512, h = m.height || 512;
    const ratio = Math.min(scale, 4096 / Math.max(w, h));
    const out = await sharp(buf).rotate().resize(Math.round(w * ratio), Math.round(h * ratio), { kernel: 'lanczos3' })
        .sharpen({ sigma: 1.1, m1: 0.8, m2: 2.5 }).modulate({ saturation: 1.05 }).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer();
    res.set({ 'X-Original-Size': `${w}x${h}`, 'X-Result-Size': `${Math.round(w * ratio)}x${Math.round(h * ratio)}` });
    return sendImage(res, out, 'image/jpeg');
});
// Unblur (kurangi noise lalu pertajam)
const unblur: Handler = wrap(async (req, res) => {
    const buf = await loadBuf(req);
    const level = Math.min(Math.max(parseInt(q(req, 'level') || '2', 10) || 2, 1), 3);
    const m = await sharp(buf).metadata().catch(() => { throw bad('File bukan gambar yang valid'); });
    const w = m.width || 512, h = m.height || 512;
    const up = Math.max(w, h) < 1200 ? Math.min(2, 2400 / Math.max(w, h)) : 1;
    const out = await sharp(buf).rotate().median(3).resize(Math.round(w * up), Math.round(h * up), { kernel: 'lanczos3' })
        .sharpen({ sigma: 0.8 + level * 0.5, m1: 1, m2: 2 + level }).linear(1.04, -4).jpeg({ quality: 95 }).toBuffer();
    return sendImage(res, out, 'image/jpeg');
});

// Konversi media lewat engine converter Ayaka (/tools/convert)
const viaConvert = (to: string, extra: Record<string, any> = {}): Handler => async (req, res) => {
    const src = q(req, 'url');
    if (!src && !q(req, 'file', 'base64')) return res.status(400).json({ status: false, creator: CREATOR, channel: CHANNEL, message: "Parameter 'url' (link media publik) wajib diisi" });
    req.query = { ...(req.query || {}), to, ...extra };
    return convertRoutes['convert'](req, res);
};
const toaudio = viaConvert('mp3');
const tovn = viaConvert('ogg');
const tovideo = viaConvert('mp4');

// =====================================================================
// ULTIMATE (Ultimate saja)
// =====================================================================
async function aiText(messages: any[], timeout = 50000) {
    const r = await axios.post('https://text.pollinations.ai/openai', { model: 'openai', messages, private: true }, { timeout, headers: { 'Content-Type': 'application/json', ...(process.env.POLLINATIONS_TOKEN ? { Authorization: `Bearer ${process.env.POLLINATIONS_TOKEN}` } : {}) }, validateStatus: () => true });
    if (r.status === 402 || r.status === 429) { const e: any = new Error('Server AI sedang sibuk (antrean penuh), coba lagi ±1 menit'); e.code = 400; throw e; }
    const out = r.data?.choices?.[0]?.message?.content;
    if (r.status >= 400 || !out) throw new Error('AI tidak memberi jawaban, coba lagi');
    return String(out).trim();
}
const caribug: Handler = wrap(async (req, res) => {
    const code = need(req, 'code', 'text', 'q');
    if (code.length > 12000) throw bad('Kode maksimal 12.000 karakter');
    const lang = q(req, 'lang', 'bahasa') || 'otomatis';
    const answer = await aiText([
        { role: 'system', content: 'Kamu reviewer kode senior. Jawab dalam Bahasa Indonesia. Format: 1) Daftar bug / masalah (baris + penjelasan singkat), 2) Kode yang sudah diperbaiki dalam satu blok kode. Jika tidak ada bug, katakan dengan jelas.' },
        { role: 'user', content: `Bahasa pemrograman: ${lang}\n\n${code}` },
    ]);
    const fixed = answer.match(/```[\w-]*\n([\s\S]*?)```/)?.[1]?.trim() || null;
    return ok(res, { bahasa: lang, analisis: answer, kode_perbaikan: fixed }, 'Analisis bug selesai');
});
// Kirim 1 pesan anonim ke NGL (tanpa mode spam)
const sendngl: Handler = wrap(async (req, res) => {
    const raw = need(req, 'username', 'url', 'link');
    const username = (raw.match(/ngl\.link\/([\w.-]+)/i)?.[1] || raw).replace(/^@/, '');
    if (!/^[\w.-]{1,40}$/.test(username)) throw bad('Username / link NGL tidak valid, contoh: https://ngl.link/username');
    const pesan = need(req, 'pesan', 'text', 'message');
    if (pesan.length > 500) throw bad('Pesan maksimal 500 karakter');
    const page = await axios.get(`https://ngl.link/${username}`, { timeout: 15000, headers: { 'User-Agent': UA }, validateStatus: () => true, maxRedirects: 0 });
    if (page.status !== 200) throw bad(`Akun NGL '${username}' tidak ditemukan`);
    const body = new URLSearchParams({ username, question: pesan, deviceId: crypto.randomUUID(), gameSlug: '', referrer: '' });
    const r = await axios.post('https://ngl.link/api/submit', body.toString(), { timeout: 15000, headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'User-Agent': UA, 'X-Requested-With': 'XMLHttpRequest', Referer: `https://ngl.link/${username}` }, validateStatus: () => true });
    if (r.status === 429) throw bad('Terlalu sering mengirim, tunggu sebentar');
    if (r.status >= 400 || !r.data?.questionId) throw new Error('Gagal mengirim pesan NGL');
    return ok(res, { username, link: `https://ngl.link/${username}`, pesan, question_id: r.data.questionId, terkirim: 1 }, 'Pesan NGL terkirim');
});

export const toolsV3Routes: Record<string, Handler> = {
    // FREE
    'readmore-v3': readmore,
    'styleteks-v3': styleteks,
    'cjstoesm-v3': cjstoesm,
    'esmtocjs-v3': esmtocjs,
    'kalkulatormbg-v3': kalkulatormbg,
    'hitungwrmlbb-v3': hitungwrmlbb,
    'nikparser-v3': nikparser,
    'ipwho-v3': ipwho,
    'lookup-v3': lookup,
    'getpaste-v3': getpaste,
    'txt2qr-v3': txt2qr,
    'cekidch-v3': cekidch,
    'emojitoimage-v3': emojitoimage,
    'ssweb-v3': ssweb,
    // PRO
    'qrcustom-v3': qrcustom,
    'carbon-v3': carbon,
    'emojitoanimasi-v3': emojitoanimasi,
    'qwa-v3': qwa,
    'invoicemaker-v3': invoicemaker,
    'dafont-v3': dafont,
    'dafont-download-v3': dafontDownload,
    'ocr-v3': ocr,
    'toimg-v3': toimg,
    'phishing-v3': phishing,
    // MAX
    'hd-v3': hd,
    'unblur-v3': unblur,
    'toaudio-v3': toaudio,
    'tovn-v3': tovn,
    'tovideo-v3': tovideo,
    // ULTIMATE
    'caribug-v3': caribug,
    'sendngl-v3': sendngl,
};

// Plan minimal per endpoint (key = route lengkap /api/v1/<key>). FREE tidak dicantumkan.
const P = (names: string[], plan: 'pro' | 'max' | 'ultimate') => Object.fromEntries(names.map(n => [`tools/${n}`, plan]));
export const TOOLS_V3_PLANS: Record<string, 'pro' | 'max' | 'ultimate'> = {
    ...P(['qrcustom-v3', 'carbon-v3', 'emojitoanimasi-v3', 'qwa-v3', 'invoicemaker-v3', 'dafont-v3', 'dafont-download-v3', 'ocr-v3', 'toimg-v3', 'phishing-v3'], 'pro'),
    ...P(['hd-v3', 'unblur-v3', 'toaudio-v3', 'tovn-v3', 'tovideo-v3'], 'max'),
    ...P(['caribug-v3', 'sendngl-v3'], 'ultimate'),
};
