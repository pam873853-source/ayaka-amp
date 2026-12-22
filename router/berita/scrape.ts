/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Kategori "Berita" — endpoint tools (berita, cuaca, lirik, kurs, jadwal shalat, bola, brat, dll.)
 * Semua diakses lewat server Ayaka: <baseUrl>/berita/<nama>?apikey=amk_xxx
 *
 * Kredit sumber: diadaptasi dari "Finz Tools Scraper" oleh IzzXd
 * (base https://www.finz.web.id, saluran https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325).
 *
 * Fitur login (gempa, kodepos, whois, tts, chord, downloader, dll.) butuh env BERITA_TOKEN
 * (token akun finz.web.id; FINZ_TOKEN lama tetap dibaca). Bila kosong, endpoint tsb membalas 503 dengan pesan jelas.
 */
import axios from 'axios';
import { ok, fail, q, wrap, bad, Handler, UA, sendImage } from '../_ayaka';

const BASE = 'https://www.finz.web.id';
const HEADERS = { 'User-Agent': UA, Accept: 'application/json', Referer: BASE + '/' };

async function upstream(path: string, opt: { login?: boolean; method?: string; body?: any } = {}) {
    const headers: Record<string, string> = { ...HEADERS };
    if (opt.login) {
        const token = process.env.BERITA_TOKEN || process.env.FINZ_TOKEN || '';
        if (!token) { const e: any = new Error('Fitur ini belum aktif di server (token belum diisi)'); e.code = 503; throw e; }
        headers.Authorization = 'Bearer ' + token;
    }
    if (opt.body) headers['Content-Type'] = 'application/json';
    const r = await axios.request({
        url: BASE + path, method: (opt.method || 'GET') as any, headers, data: opt.body,
        timeout: 20000, validateStatus: () => true, responseType: 'text', transformResponse: (x) => x
    });
    let data: any;
    try { data = JSON.parse(String(r.data)); } catch { data = { raw: String(r.data).slice(0, 300) }; }
    if (r.status >= 400 || data?.ok === false) {
        const e: any = new Error(data?.error || data?.message || `Upstream HTTP ${r.status}`);
        e.response = { status: r.status };
        throw e;
    }
    return data;
}

const clamp = (v: any, def: number, max: number) => Math.max(1, Math.min(Number(v) || def, max));
const need = (v: string, name: string) => { if (!v) throw bad(`Parameter "${name}" wajib diisi`); return v; };
const todayJkt = (fmt: 'dmy' | 'ymd') => {
    const d = new Date(Date.now() + 7 * 3600e3);
    const dd = String(d.getUTCDate()).padStart(2, '0'), mm = String(d.getUTCMonth() + 1).padStart(2, '0'), yy = d.getUTCFullYear();
    return fmt === 'dmy' ? `${dd}-${mm}-${yy}` : `${yy}${mm}${dd}`;
};
// wrap() bawaan hanya kenal 400/502/500 — tangani 503 (fitur login belum aktif) di sini
const w = (fn: Handler): Handler => wrap(async (req, res) => {
    try { return await fn(req, res); } catch (e: any) {
        if (e?.code === 503) return fail(res, 503, e.message);
        throw e;
    }
});

// ---------- fitur tamu (tanpa login) ----------
const berita = w(async (req, res) => {
    const data = await upstream('/api/news');
    const items = Array.isArray(data.items) ? data.items : [];
    return ok(res, { total: items.length, results: items.slice(0, clamp(q(req, 'limit'), 10, 50)) });
});

async function geo(name: string) {
    const data = await upstream('/api/ext?a=geo&name=' + encodeURIComponent(name));
    return Array.isArray(data.results) ? data.results : [];
}

const kota = w(async (req, res) => {
    const query = need(q(req, 'q', 'query', 'kota'), 'q');
    const results = await geo(query);
    return ok(res, { query, total: results.length, results });
});

const cuaca = w(async (req, res) => {
    const city = need(q(req, 'kota', 'city', 'q'), 'kota');
    const place = (await geo(city))[0];
    if (!place) throw bad('Kota tidak ditemukan');
    const qs = new URLSearchParams({
        latitude: String(place.latitude), longitude: String(place.longitude),
        current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
        hourly: 'temperature_2m,weather_code,precipitation_probability',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
        forecast_days: '7', timezone: place.timezone || 'auto'
    });
    const f = await upstream('/api/ext?a=forecast&' + qs.toString());
    return ok(res, {
        city: place.name, region: place.admin1 || '', country: place.country || '',
        latitude: place.latitude, longitude: place.longitude, timezone: f.timezone || place.timezone || '',
        current: f.current || {}, units: f.current_units || {}, daily: f.daily || {}, hourly: f.hourly || {}
    });
});

const lirik = w(async (req, res) => {
    const query = need(q(req, 'q', 'query', 'judul'), 'q');
    const data = await upstream('/api/ext?a=lrclib&q=' + encodeURIComponent(query));
    const items = Array.isArray(data) ? data : [];
    return ok(res, {
        query, total: items.length,
        results: items.slice(0, clamp(q(req, 'limit'), 3, 10)).map((it: any) => ({
            id: it.id, title: it.trackName || it.name || '', artist: it.artistName || '', album: it.albumName || '',
            duration: it.duration ?? null, instrumental: Boolean(it.instrumental),
            plainLyrics: it.plainLyrics || '', syncedLyrics: it.syncedLyrics || ''
        }))
    });
});

const lirikSuggest = w(async (req, res) => {
    const query = need(q(req, 'q', 'query'), 'q');
    const data = await upstream('/api/ext?a=ovh_suggest&q=' + encodeURIComponent(query));
    const items = Array.isArray(data.data) ? data.data : [];
    return ok(res, {
        query, total: items.length,
        results: items.slice(0, clamp(q(req, 'limit'), 10, 25)).map((it: any) => ({
            id: it.id, title: it.title || '', duration: it.duration ?? null, artist: it.artist?.name || '',
            album: it.album?.title || '', cover: it.album?.cover_medium || '', preview: it.preview || ''
        }))
    });
});

const lirikOvh = w(async (req, res) => {
    const artist = need(q(req, 'artist', 'artis'), 'artist');
    const title = need(q(req, 'title', 'judul'), 'title');
    const data = await upstream('/api/ext?a=lyrics_ovh&artist=' + encodeURIComponent(artist) + '&title=' + encodeURIComponent(title));
    if (!data.lyrics) throw bad('Lirik tidak ditemukan');
    return ok(res, { artist, title, lyrics: data.lyrics });
});

const currencies = w(async (_req, res) => {
    const data = await upstream('/api/ext?a=fx_currencies');
    return ok(res, { total: Object.keys(data).length, results: data });
});

const kurs = w(async (req, res) => {
    const from = need(q(req, 'from', 'dari'), 'from').toUpperCase();
    const to = need(q(req, 'to', 'ke'), 'to').toUpperCase();
    const amount = Number(q(req, 'amount', 'jumlah')) || 1;
    const data = await upstream('/api/ext?a=fx_latest&base=' + encodeURIComponent(from) + '&symbols=' + encodeURIComponent(to));
    const rate = data.rates?.[to];
    if (rate == null) throw bad('Kurs tidak ditemukan');
    return ok(res, { from, to, amount, rate, converted: amount * rate, date: data.date || '' });
});

const kursAll = w(async (req, res) => {
    const base = (q(req, 'base') || 'USD').toUpperCase();
    const data = await upstream('/api/ext?a=er_latest&base=' + encodeURIComponent(base));
    return ok(res, { base: data.base_code || base, updated: data.time_last_update_utc || '', rates: data.rates || {} });
});

const jadwalShalat = w(async (req, res) => {
    const city = need(q(req, 'kota', 'city'), 'kota');
    const day = q(req, 'tanggal', 'date') || todayJkt('dmy');
    if (!/^\d{2}-\d{2}-\d{4}$/.test(day)) throw bad('Format tanggal harus dd-mm-yyyy');
    const data = await upstream('/api/ext?a=prayer&p=timingsByCity/' + encodeURIComponent(day) + '&city=' + encodeURIComponent(city) + '&country=Indonesia&method=20');
    const d = data.data || {};
    return ok(res, { city, date: day, readableDate: d.date?.readable || '', hijri: d.date?.hijri?.date || '', timings: d.timings || {}, timezone: d.meta?.timezone || '' });
});

const bola = w(async (req, res) => {
    const day = q(req, 'tanggal', 'date') || todayJkt('ymd');
    if (!/^\d{8}$/.test(day)) throw bad('Format tanggal harus yyyymmdd');
    let data: any;
    try { data = await upstream('/api/ext?a=espn&league=all&dates=' + day + '&limit=200'); }
    catch {
        // cadangan: ESPN langsung (sumber utama kadang diblokir ESPN)
        data = (await axios.get(`https://site.api.espn.com/apis/site/v2/sports/soccer/all/scoreboard?dates=${day}&limit=200`, { timeout: 20000, headers: { 'User-Agent': UA } })).data;
    }
    const events = Array.isArray(data?.events) ? data.events : [];
    return ok(res, {
        date: day, total: events.length,
        results: events.slice(0, clamp(q(req, 'limit'), 20, 100)).map((ev: any) => {
            const c = (ev.competitions || [])[0] || {};
            return {
                id: ev.id, name: ev.name || '', shortName: ev.shortName || '', date: ev.date || '',
                league: ev.season?.slug || '', status: ev.status?.type?.description || '', venue: c.venue?.fullName || '',
                teams: (c.competitors || []).map((t: any) => ({ name: t.team?.displayName || '', score: t.score ?? null, homeAway: t.homeAway || '', winner: Boolean(t.winner) }))
            };
        })
    });
});

const bratImg = (video: boolean): Handler => w(async (req, res) => {
    const text = need(q(req, 'text', 'teks', 'q'), 'text').slice(0, 300);
    const r = await axios.get(BASE + (video ? '/api/bratvid?text=' : '/api/brat?text=') + encodeURIComponent(text), {
        responseType: 'arraybuffer', timeout: 30000, headers: { 'User-Agent': UA, Referer: BASE + '/' }
    });
    const buf = Buffer.from(r.data);
    if (buf.length < 100) throw new Error('Gagal membuat gambar brat');
    return sendImage(res, buf, String(r.headers['content-type'] || (video ? 'image/gif' : 'image/png')));
});

// ---------- fitur login (butuh env BERITA_TOKEN) ----------
const DOWNLOADERS: Record<string, string> = {
    youtube: '/api/youtube', tiktok: '/api/ext?a=tiktok', instagram: '/api/instagram', facebook: '/api/facebook',
    twitter: '/api/twitter', snackvideo: '/api/snackvideo', applemusic: '/api/applemusic', spotify: '/api/spotify',
    mediafire: '/api/mediafire', sfile: '/api/sfile', pinterest: '/api/chess?route=apihub&s=pinterest',
    soundcloud: '/api/chess?route=apihub&s=soundcloud'
};
const strip = (d: any) => { if (d && typeof d === 'object') { delete d.ok; } return d; };

const download = w(async (req, res) => {
    const platform = need(q(req, 'platform'), 'platform').toLowerCase();
    const url = need(q(req, 'url'), 'url');
    if (!DOWNLOADERS[platform]) throw bad('Platform harus: ' + Object.keys(DOWNLOADERS).join(', '));
    let path = DOWNLOADERS[platform] + (DOWNLOADERS[platform].includes('?') ? '&url=' : '?url=') + encodeURIComponent(url);
    if (platform === 'youtube') path += '&info=1';
    return ok(res, { platform, data: strip(await upstream(path, { login: true })) });
});
const gempa = w(async (_req, res) => ok(res, strip(await upstream('/api/chess?route=gempa', { login: true }))));
const kodepos = w(async (req, res) => {
    const query = need(q(req, 'q', 'query'), 'q');
    const d = await upstream('/api/chess?route=kodepos&q=' + encodeURIComponent(query), { login: true });
    return ok(res, { query, total: d.total ?? (d.results || []).length, results: d.results || [] });
});
const whois = w(async (req, res) => {
    const domain = need(q(req, 'domain'), 'domain');
    return ok(res, { domain, data: strip(await upstream('/api/whois', { login: true, method: 'POST', body: { domain } })) });
});
const tts = w(async (req, res) => {
    const text = need(q(req, 'text', 'teks'), 'text');
    const lang = q(req, 'lang') || 'id';
    return ok(res, { text, lang, data: strip(await upstream('/api/tts', { login: true, method: 'POST', body: { text, lang, slow: false } })) });
});
const chord = w(async (req, res) => {
    const query = need(q(req, 'q', 'query'), 'q');
    return ok(res, { query, data: strip(await upstream('/api/chord?q=' + encodeURIComponent(query), { login: true })) });
});
const spotifySearch = w(async (req, res) => {
    const query = need(q(req, 'q', 'query'), 'q');
    return ok(res, { query, data: strip(await upstream('/api/spotify?action=search&q=' + encodeURIComponent(query), { login: true })) });
});
const tiktokFinder = w(async (req, res) => {
    const username = need(q(req, 'username', 'user'), 'username').replace(/^@/, '');
    return ok(res, { username, data: strip(await upstream('/api/tiktokfinder', { login: true, method: 'POST', body: { username } })) });
});
const gdrive = w(async (req, res) => {
    const url = need(q(req, 'url'), 'url');
    return ok(res, { url, data: strip(await upstream('/api/chess?route=gdrive&url=' + encodeURIComponent(url), { login: true })) });
});

export const beritaRoutes: Record<string, Handler> = {
    berita, cuaca, kota, lirik, 'lirik-suggest': lirikSuggest, 'lirik-ovh': lirikOvh,
    currencies, kurs, 'kurs-all': kursAll, 'jadwal-shalat': jadwalShalat, bola,
    brat: bratImg(false), bratvid: bratImg(true),
    download, gempa, kodepos, whois, tts, chord, 'spotify-search': spotifySearch, tiktokfinder: tiktokFinder, gdrive
};
