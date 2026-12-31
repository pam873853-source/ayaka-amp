/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint tools tambahan (padanan /api/tools BetaBotz) — diproses langsung oleh server Ayaka.
 */
import axios from 'axios';
import crypto from 'crypto';
import dns from 'dns/promises';
import sharp from 'sharp';
import * as cheerio from 'cheerio';
import { ok, q, wrap, bad, Handler, UA, getBuffer, sendImage, pick, rand, proxy } from '../_ayaka';

const need = (req: any, ...n: string[]) => { const v = q(req, ...n); if (!v) throw bad(`Parameter '${n[0]}' wajib diisi`); return v; };
const needUrl = (req: any, n = 'url') => { const v = need(req, n); if (!/^https?:\/\//i.test(v)) throw bad(`Parameter '${n}' harus diawali http:// atau https://`); return v; };

// ---------- 2FA / TOTP ----------
function b32(s: string) {
    const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = ''; const out: number[] = [];
    for (const c of s.toUpperCase().replace(/[^A-Z2-7]/g, '')) bits += A.indexOf(c).toString(2).padStart(5, '0');
    for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
    return Buffer.from(out);
}
const totp: Handler = wrap(async (req, res) => {
    const secret = need(req, 'secret', 'code');
    const key = b32(secret); if (key.length < 5) throw bad("Parameter 'secret' bukan base32 yang valid");
    const step = 30, now = Math.floor(Date.now() / 1000), ctr = Math.floor(now / step);
    const gen = (c: number) => {
        const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(c));
        const h = crypto.createHmac('sha1', key).update(b).digest(); const o = h[h.length - 1] & 15;
        return String(((h.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, '0');
    };
    return ok(res, { token: gen(ctr), berikutnya: gen(ctr + 1), sisa_detik: step - (now % step), periode: step });
});

// ---------- cek redirect ----------
const cekredirect: Handler = wrap(async (req, res) => {
    let url = needUrl(req); const chain: any[] = [];
    for (let i = 0; i < 15; i++) {
        const r = await axios.get(url, { maxRedirects: 0, validateStatus: () => true, timeout: 15000, headers: { 'User-Agent': UA }, responseType: 'stream' });
        r.data.destroy?.();
        chain.push({ url, status: r.status });
        const loc = r.headers.location; if (!(r.status >= 300 && r.status < 400 && loc)) break;
        url = new URL(loc, url).toString();
    }
    return ok(res, { awal: chain[0].url, akhir: chain[chain.length - 1].url, total_redirect: chain.length - 1, rantai: chain });
});

// ---------- countdown ----------
const countdown: Handler = wrap(async (req, res) => {
    const t = need(req, 'tanggal', 'date'); const d = new Date(/T|:/.test(t) ? t : t + 'T00:00:00+07:00');
    if (isNaN(+d)) throw bad("Format 'tanggal' tidak valid, contoh: 2027-01-01");
    let s = Math.floor((+d - Date.now()) / 1000); const lewat = s < 0; s = Math.abs(s);
    return ok(res, { target: d.toISOString(), sudah_lewat: lewat, hari: Math.floor(s / 86400), jam: Math.floor(s % 86400 / 3600), menit: Math.floor(s % 3600 / 60), detik: s % 60, total_detik: s });
});

// ---------- temp mail (mail.tm) ----------
const MT = 'https://api.mail.tm';
const GM = 'https://api.guerrillamail.com/ajax.php';
// mail.tm dulu; bila domain kosong / gagal -> Guerrilla Mail (token diawali "gm:")
async function mailtmCreate() {
    const { data: dom } = await axios.get(MT + '/domains', { timeout: 15000 });
    const domain = (dom['hydra:member'] || dom)[0]?.domain; if (!domain) throw new Error('Domain mail.tm kosong');
    const address = `ayaka${crypto.randomBytes(5).toString('hex')}@${domain}`, password = crypto.randomBytes(9).toString('hex');
    await axios.post(MT + '/accounts', { address, password }, { timeout: 15000 });
    const { data: tk } = await axios.post(MT + '/token', { address, password }, { timeout: 15000 });
    return { email: address, token: tk.token, provider: 'mail.tm' };
}
async function gmCreate() {
    const { data } = await axios.get(GM, { params: { f: 'get_email_address', lang: 'en' }, timeout: 15000, headers: { 'User-Agent': UA } });
    if (!data?.email_addr || !data?.sid_token) throw new Error('Domain temp mail tidak tersedia');
    return { email: data.email_addr, token: 'gm:' + data.sid_token, provider: 'guerrillamail', berlaku: '60 menit' };
}
const tempmail: Handler = wrap(async (_req, res) => {
    let r: any;
    try { r = await mailtmCreate(); } catch (e) { r = await gmCreate(); }
    return ok(res, { ...r, catatan: "Gunakan 'token' di endpoint tools/cek-msg-tmp-mail untuk membaca pesan masuk" });
});
const cekmail: Handler = wrap(async (req, res) => {
    const token = need(req, 'token');
    if (token.startsWith('gm:')) {
        const sid = token.slice(3);
        const { data } = await axios.get(GM, { params: { f: 'check_email', seq: 0, sid_token: sid }, timeout: 15000, headers: { 'User-Agent': UA } });
        const list = (data?.list || []).slice(0, 10);
        const pesan = await Promise.all(list.map(async (m: any) => {
            const { data: d } = await axios.get(GM, { params: { f: 'fetch_email', email_id: m.mail_id, sid_token: sid }, timeout: 15000, headers: { 'User-Agent': UA } });
            return { dari: d.mail_from, subjek: d.mail_subject, tanggal: d.mail_timestamp ? new Date(d.mail_timestamp * 1000).toISOString() : d.mail_date, teks: cheerio.load(String(d.mail_body || '')).text().trim() };
        }));
        return ok(res, { email: data?.email, total: pesan.length, pesan });
    }
    const H = { Authorization: 'Bearer ' + token };
    const { data } = await axios.get(MT + '/messages', { headers: H, timeout: 15000 });
    const list = data['hydra:member'] || data || [];
    const pesan = await Promise.all(list.slice(0, 10).map(async (m: any) => {
        const { data: d } = await axios.get(MT + '/messages/' + m.id, { headers: H, timeout: 15000 });
        return { dari: d.from?.address, subjek: d.subject, tanggal: d.createdAt, teks: d.text || cheerio.load(String(d.html || '')).text() };
    }));
    return ok(res, { total: pesan.length, pesan });
});

// ---------- cuaca (Open-Meteo) ----------
const WMO: Record<number, string> = { 0: 'Cerah', 1: 'Cerah berawan', 2: 'Berawan sebagian', 3: 'Berawan', 45: 'Berkabut', 48: 'Kabut beku', 51: 'Gerimis ringan', 53: 'Gerimis', 55: 'Gerimis lebat', 61: 'Hujan ringan', 63: 'Hujan sedang', 65: 'Hujan lebat', 66: 'Hujan beku', 67: 'Hujan beku lebat', 71: 'Salju ringan', 73: 'Salju', 75: 'Salju lebat', 80: 'Hujan lokal ringan', 81: 'Hujan lokal', 82: 'Hujan lokal lebat', 95: 'Badai petir', 96: 'Badai petir + es', 99: 'Badai petir + es lebat' };
async function geocode(name: string) {
    const { data } = await axios.get('https://geocoding-api.open-meteo.com/v1/search', { params: { name, count: 1, language: 'id' }, timeout: 15000 });
    const g = data?.results?.[0]; if (!g) throw bad(`Lokasi '${name}' tidak ditemukan`); return g;
}
// Open-Meteo kadang kena limit harian (IP server dipakai bersama) -> cadangan wttr.in
async function cuacaWttr(kota: string) {
    const { data } = await axios.get(`https://wttr.in/${encodeURIComponent(kota)}`, { params: { format: 'j1', lang: 'id' }, timeout: 20000, headers: { 'User-Agent': 'curl/8.5.0' } });
    const c = data?.current_condition?.[0]; const a = data?.nearest_area?.[0];
    if (!c) throw bad(`Lokasi '${kota}' tidak ditemukan`);
    const desc = (x: any) => x?.lang_id?.[0]?.value || x?.weatherDesc?.[0]?.value || '';
    return {
        lokasi: [a?.areaName?.[0]?.value, a?.region?.[0]?.value, a?.country?.[0]?.value].filter(Boolean).join(', ') || kota,
        latitude: Number(a?.latitude) || null, longitude: Number(a?.longitude) || null, zona_waktu: null,
        sekarang: { waktu: c.localObsDateTime || c.observation_time || null, cuaca: desc(c), suhu: c.temp_C + '°C', terasa: c.FeelsLikeC + '°C', kelembapan: c.humidity + '%', angin: c.windspeedKmph + ' km/j', arah_angin: c.winddirDegree + '°', tekanan: c.pressure + ' hPa', curah_hujan: c.precipMM + ' mm' },
        prakiraan: (data.weather || []).map((d: any) => ({ tanggal: d.date, cuaca: desc(d.hourly?.[4] || d.hourly?.[0]), min: d.mintempC + '°C', max: d.maxtempC + '°C', peluang_hujan: Math.max(...(d.hourly || []).map((h: any) => Number(h.chanceofrain) || 0)) + '%' })),
        sumber: 'wttr.in',
    };
}
const cuaca: Handler = wrap(async (req, res) => {
    const kota = need(req, 'kota', 'q', 'text');
    const g = await geocode(kota).catch((e: any) => { if (e?.status === 400 || /tidak ditemukan/.test(e?.message)) throw e; return null; });
    let data: any = null;
    if (g) {
        try {
            ({ data } = await axios.get('https://api.open-meteo.com/v1/forecast', { timeout: 15000, params: { latitude: g.latitude, longitude: g.longitude, timezone: 'auto',
                current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl,precipitation',
                daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max', forecast_days: 3 } }));
        } catch (e) { data = null; }
    }
    if (!g || !data?.current) return ok(res, await cuacaWttr(g ? `${g.latitude},${g.longitude}` : kota).then((r) => (g ? { ...r, lokasi: `${g.name}${g.admin1 ? ', ' + g.admin1 : ''}, ${g.country}` } : r)));
    const c = data.current;
    return ok(res, { lokasi: `${g.name}${g.admin1 ? ', ' + g.admin1 : ''}, ${g.country}`, latitude: g.latitude, longitude: g.longitude, zona_waktu: data.timezone,
        sekarang: { waktu: c.time, cuaca: WMO[c.weather_code] || String(c.weather_code), suhu: c.temperature_2m + '°C', terasa: c.apparent_temperature + '°C', kelembapan: c.relative_humidity_2m + '%', angin: c.wind_speed_10m + ' km/j', arah_angin: c.wind_direction_10m + '°', tekanan: c.pressure_msl + ' hPa', curah_hujan: c.precipitation + ' mm' },
        prakiraan: data.daily.time.map((t: string, i: number) => ({ tanggal: t, cuaca: WMO[data.daily.weather_code[i]] || '', min: data.daily.temperature_2m_min[i] + '°C', max: data.daily.temperature_2m_max[i] + '°C', peluang_hujan: data.daily.precipitation_probability_max[i] + '%' })) });
});

// ---------- konversi mata uang ----------
const cvuang: Handler = wrap(async (req, res) => {
    const from = need(req, 'from', 'dari').toUpperCase(), to = need(req, 'to', 'ke').toUpperCase();
    const amount = parseFloat(q(req, 'amount', 'jumlah') || '1'); if (isNaN(amount)) throw bad("Parameter 'amount' harus angka");
    const { data } = await axios.get(`https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`, { timeout: 15000 });
    if (data.result !== 'success') throw bad(`Mata uang '${from}' tidak dikenal`);
    const rate = data.rates[to]; if (!rate) throw bad(`Mata uang '${to}' tidak dikenal`);
    return ok(res, { dari: from, ke: to, jumlah: amount, kurs: rate, hasil: +(amount * rate).toFixed(4), hasil_format: new Intl.NumberFormat('id-ID', { style: 'currency', currency: to }).format(amount * rate), update: data.time_last_update_utc });
});

// ---------- decode QR ----------
const decodeqr: Handler = wrap(async (req, res) => {
    const url = needUrl(req);
    const { data } = await axios.get('https://api.qrserver.com/v1/read-qr-code/', { params: { fileurl: url }, timeout: 20000 });
    const s = data?.[0]?.symbol?.[0];
    if (!s || s.error || !s.data) throw bad('QR code tidak terbaca dari gambar tersebut');
    return ok(res, { hasil: s.data });
});

// ---------- email check ----------
const emailcheck: Handler = wrap(async (req, res) => {
    const email = need(req, 'email').toLowerCase();
    const valid = /^[^\s@]+@[^\s@]+\.[a-z0-9-]{2,}$/i.test(email); const domain = email.split('@')[1] || '';
    let mx: any[] = []; try { mx = valid ? await dns.resolveMx(domain) : []; } catch { }
    if (valid && !mx.length) try {
        const { data } = await axios.get('https://dns.google/resolve', { params: { name: domain, type: 'MX' }, timeout: 10000 });
        mx = (data.Answer || []).filter((a: any) => a.type === 15).map((a: any) => { const [p, e] = String(a.data).split(' '); return { priority: +p, exchange: e.replace(/\.$/, '') }; });
    } catch { }
    const disposable = /(mailinator|tempmail|10minutemail|guerrillamail|yopmail|trashmail|mail\.tm|temp-mail|sharklasers|dispostable)/i.test(domain);
    return ok(res, { email, format_valid: valid, domain, mx_ditemukan: mx.length > 0, mx: mx.sort((a, b) => a.priority - b.priority).map(m => m.exchange), disposable, bisa_menerima_email: valid && mx.length > 0 });
});

// ---------- random address (randomuser.me) ----------
const randomaddress: Handler = wrap(async (req, res) => {
    const nat = (q(req, 'negara', 'country') || pick(['us', 'gb', 'au', 'ca', 'de', 'fr', 'nl', 'nz'])).toLowerCase();
    const { data } = await axios.get('https://randomuser.me/api/', { params: { nat }, timeout: 15000 });
    const u = data.results?.[0]; if (!u) throw new Error('Gagal membuat alamat');
    const l = u.location;
    return ok(res, { nama: `${u.name.first} ${u.name.last}`, gender: u.gender, jalan: `${l.street.number} ${l.street.name}`, kota: l.city, provinsi: l.state, negara: l.country, kode_pos: String(l.postcode), telepon: u.phone, email: u.email, koordinat: l.coordinates });
});

// ---------- style text ----------
const NORMAL = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const mapFrom = (base: number[], digits?: number) => (c: string) => {
    const i = NORMAL.indexOf(c); if (i < 0) return c;
    if (i >= 52) return digits !== undefined ? String.fromCodePoint(digits + i - 52) : c;
    return String.fromCodePoint(i < 26 ? base[0] + i : base[1] + i - 26);
};
const STYLES: Record<string, (c: string) => string> = {
    bold: mapFrom([0x1d41a, 0x1d400], 0x1d7ce), italic: mapFrom([0x1d44e, 0x1d434]), bolditalic: mapFrom([0x1d482, 0x1d468]),
    script: mapFrom([0x1d4ea, 0x1d4d0]), fraktur: mapFrom([0x1d586, 0x1d56c]), doublestruck: mapFrom([0x1d552, 0x1d538], 0x1d7d8),
    sans: mapFrom([0x1d5ba, 0x1d5a0], 0x1d7e2), sansbold: mapFrom([0x1d5ee, 0x1d5d4], 0x1d7ec), monospace: mapFrom([0x1d68a, 0x1d670], 0x1d7f6),
    fullwidth: mapFrom([0xff41, 0xff21], 0xff10), circled: mapFrom([0x24d0, 0x24b6]),
    smallcaps: c => ({ a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' } as any)[c.toLowerCase()] || c,
    strike: c => c + '\u0336', underline: c => c + '\u0332'
};
const styletext: Handler = wrap(async (req, res) => {
    const text = need(req, 'text');
    return ok(res, Object.entries(STYLES).map(([name, f]) => ({ name, result: [...text].map(f).join('') })));
});

// ---------- tinyurl ----------
const tinyurl: Handler = wrap(async (req, res) => {
    const url = needUrl(req);
    const { data } = await axios.get('https://tinyurl.com/api-create.php?url=' + encodeURIComponent(url), { timeout: 15000, responseType: 'text', headers: { 'User-Agent': UA } });
    if (!/^https?:\/\//.test(String(data))) throw new Error('Gagal memendekkan URL');
    return ok(res, { asli: url, pendek: String(data).trim() });
});

// ---------- webp -> png ----------
const webp2png: Handler = wrap(async (req, res) => {
    const buf = await getBuffer(needUrl(req));
    return sendImage(res, await sharp(buf, { animated: false }).png().toBuffer());
});

// ---------- whois (RDAP) ----------
const whois: Handler = wrap(async (req, res) => {
    const domain = need(req, 'domain', 'q').replace(/^https?:\/\//, '').split('/')[0].toLowerCase();
    const { data } = await axios.get('https://rdap.org/domain/' + encodeURIComponent(domain), { timeout: 20000, headers: { Accept: 'application/rdap+json' } });
    const ev = (a: string) => data.events?.find((e: any) => e.eventAction === a)?.eventDate || null;
    const ent = (role: string) => { const e = (data.entities || []).find((x: any) => x.roles?.includes(role)); const v = e?.vcardArray?.[1]; return v ? (v.find((x: any) => x[0] === 'fn') || [])[3] || null : null; };
    return ok(res, { domain: data.ldhName, status: data.status, registrar: ent('registrar'), dibuat: ev('registration'), kedaluwarsa: ev('expiration'), diperbarui: ev('last changed'), nameserver: (data.nameservers || []).map((n: any) => n.ldhName), dnssec: data.secureDNS?.delegationSigned ?? null });
});

// ---------- subdomain finder (HackerTarget) ----------
const subdomain: Handler = wrap(async (req, res) => {
    const domain = need(req, 'domain', 'q').replace(/^https?:\/\//, '').split('/')[0].toLowerCase();
    const { data } = await axios.get('https://api.hackertarget.com/hostsearch/', { params: { q: domain }, timeout: 20000, responseType: 'text' });
    const s = String(data); if (/error|API count/i.test(s) && !s.includes(',')) throw new Error(s.trim());
    const list = s.split('\n').filter(l => l.includes(',')).map(l => { const [host, ip] = l.split(','); return { host, ip }; });
    return ok(res, { domain, total: list.length, subdomain: list });
});

export const toolsExtraRoutes: Record<string, Handler> = {
    '2fa': totp, cekredirect, countdown, 'create-temp-mail': tempmail, 'cek-msg-tmp-mail': cekmail, cuaca, cvuang, 'decode-qr': decodeqr,
    'email-check': emailcheck, 'random-address': randomaddress, styletext, tinyurl, webp2png, whois, 'subdomain-finder': subdomain
};
