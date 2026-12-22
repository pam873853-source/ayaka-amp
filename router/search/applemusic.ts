/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Apple Music — cari lagu/album/artis, detail track, album + daftar lagu, profil artis
 * (album & top songs), serta lirik (synced/plain) lewat LRCLIB.
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Sumber data: iTunes Search/Lookup API (music.apple.com) & lrclib.net
 * Note: Semua request lewat server Ayaka (API key amk_ milik user).
 *       Artwork & preview audio dilewatkan proxy server Ayaka.
 */
import { ok, fail, q, wrap as baseWrap, bad, proxy, UA, Handler } from '../_ayaka';
import { Request } from '../_types';

const SOURCE = 'https://music.apple.com/';
const SEARCH_URL = 'https://itunes.apple.com/search';
const LOOKUP_URL = 'https://itunes.apple.com/lookup';
const LYRICS_URL = 'https://lrclib.net/api/search';

const notFound = (msg: string) => { const e: any = new Error(msg); e.notFound = true; return e; };
// wrap standar Ayaka + respon 404 untuk data yang tidak ditemukan
const wrap = (fn: Handler): Handler => baseWrap(async (req, res) => {
    try { return await fn(req, res); } catch (e: any) { if (e?.notFound) return fail(res, 404, e.message); throw e; }
});

function artwork(url?: string) {
    if (!url) return null;
    const t = String(url);
    return /\d+x\d+bb/i.test(t) ? t.replace(/\d+x\d+bb/i, '600x600bb') : t.replace('100x100', '600x600');
}
const media = (req: Request, u: string | null | undefined, name: string) => (u ? proxy(req, u, SOURCE, name) : null);

function numericId(raw: any) {
    const c = String(raw || '').trim().replace(/^id/i, '');
    if (!/^\d+$/.test(c)) return null;
    const n = Number(c);
    return Number.isSafeInteger(n) && n > 0 ? n : null;
}
const country = (c: any, fb = 'ID') => { const x = String(c || fb).trim().toUpperCase(); return /^[A-Z]{2}$/.test(x) ? x : fb; };

const mapSong = (req: Request, i: any) => ({
    type: 'song',
    id: i.trackId || null,
    title: i.trackName || '',
    artist: i.artistName || '',
    artist_id: i.artistId || null,
    album: i.collectionName || '',
    album_id: i.collectionId || null,
    genre: i.primaryGenreName || '',
    release_date: i.releaseDate || null,
    duration_ms: i.trackTimeMillis || 0,
    track_number: i.trackNumber || null,
    disc_number: i.discNumber || null,
    explicit: i.trackExplicitness === 'explicit',
    artwork: media(req, artwork(i.artworkUrl100), 'artwork.jpg'),
    preview_url: media(req, i.previewUrl, 'preview.m4a'),
    url: i.trackViewUrl || null,
    artist_url: i.artistViewUrl || null,
    album_url: i.collectionViewUrl || null
});
const mapAlbum = (req: Request, i: any) => ({
    type: 'album',
    id: i.collectionId || null,
    title: i.collectionName || '',
    artist: i.artistName || '',
    artist_id: i.artistId || null,
    genre: i.primaryGenreName || '',
    release_date: i.releaseDate || null,
    track_count: i.trackCount || 0,
    explicit: i.collectionExplicitness === 'explicit',
    artwork: media(req, artwork(i.artworkUrl100), 'artwork.jpg'),
    url: i.collectionViewUrl || null,
    artist_url: i.artistViewUrl || null
});
const mapArtist = (i: any) => ({
    type: 'artist',
    id: i.artistId || null,
    name: i.artistName || '',
    genre: i.primaryGenreName || '',
    url: i.artistViewUrl || null
});
function mapItem(req: Request, i: any) {
    if (!i || typeof i !== 'object') return null;
    if (i.wrapperType === 'track') return i.kind && i.kind !== 'song' ? null : mapSong(req, i);
    if (i.wrapperType === 'collection') return mapAlbum(req, i);
    if (i.wrapperType === 'artist') return mapArtist(i);
    return null;
}

// iTunes kadang membalas 5xx / lambat sesaat -> coba ulang maks 2x
async function getJson(url: URL | string, timeout = 15000, tries = 3): Promise<any> {
    let last: any;
    for (let n = 0; n < tries; n++) {
        try {
            const r = await fetch(String(url), { headers: { Accept: 'application/json', 'User-Agent': UA }, signal: AbortSignal.timeout(timeout) });
            if (r.ok) return r.json();
            last = Object.assign(new Error(`Server sumber gagal (HTTP ${r.status})`), { response: { status: r.status } });
            if (r.status < 500 && r.status !== 429) throw last;
        } catch (e: any) {
            if (e === last && e.response.status < 500 && e.response.status !== 429) throw e;
            last = e?.response ? e : Object.assign(new Error('Server sumber tidak merespons, coba lagi'), { response: { status: 504 } });
        }
        await new Promise((ok) => setTimeout(ok, 400 * (n + 1)));
    }
    throw last;
}

async function lookup(id: any, entity: string | null, opt: { country?: string; limit?: any } = {}) {
    const n = numericId(id);
    if (!n) throw bad('ID tidak valid (harus angka)');
    const u = new URL(LOOKUP_URL);
    u.searchParams.set('id', String(n));
    u.searchParams.set('country', country(opt.country));
    if (entity) u.searchParams.set('entity', entity);
    const l = Number(opt.limit);
    if (Number.isFinite(l) && l > 0) u.searchParams.set('limit', String(Math.min(Math.floor(l), 200)));
    const j: any = await getJson(u);
    if (!Array.isArray(j.results) || !j.results.length) throw notFound('Data tidak ditemukan');
    return j.results as any[];
}

async function getTrack(req: Request, id: any, c?: string) {
    const s = (await lookup(id, null, { country: c })).find((i) => i.wrapperType === 'track');
    if (!s) throw notFound('Track tidak ditemukan');
    return mapSong(req, s);
}
async function getAlbum(req: Request, id: any, c?: string) {
    const r = await lookup(id, 'song', { country: c });
    const a = r.find((i) => i.wrapperType === 'collection');
    if (!a) throw notFound('Album tidak ditemukan');
    return { ...mapAlbum(req, a), tracks: r.filter((i) => i.wrapperType === 'track').map((i) => mapSong(req, i)) };
}
async function getArtist(req: Request, id: any, c?: string, songLimit: any = 25) {
    const [albums, songs] = await Promise.all([lookup(id, 'album', { country: c }), lookup(id, 'song', { country: c, limit: songLimit || 25 })]);
    const a = albums.find((i) => i.wrapperType === 'artist');
    if (!a) throw notFound('Artist tidak ditemukan');
    return {
        ...mapArtist(a),
        albums: albums.filter((i) => i.wrapperType === 'collection').map((i) => mapAlbum(req, i)),
        top_songs: songs.filter((i) => i.wrapperType === 'track').map((i) => mapSong(req, i))
    };
}

function parseUrl(input: string) {
    let u: URL;
    try { u = new URL(String(input || '').trim()); } catch { throw bad('URL Apple Music tidak valid'); }
    if (!/(^|\.)music\.apple\.com$/i.test(u.hostname)) throw bad('URL harus berasal dari music.apple.com');
    const parts = u.pathname.split('/').filter(Boolean);
    const c = parts.length && /^[a-z]{2}$/i.test(parts[0]) ? parts[0].toUpperCase() : undefined;
    const ti = u.searchParams.get('i');
    if (ti) {
        const id = numericId(ti);
        if (!id) throw bad('ID track pada URL tidak valid');
        return { type: 'song', id, country: c };
    }
    if (parts.includes('playlist')) throw bad('URL playlist Apple Music belum didukung');
    const type = parts.includes('album') ? 'album' : parts.includes('artist') ? 'artist' : parts.includes('song') ? 'song' : null;
    if (!type) throw bad('URL Apple Music tidak dikenali (gunakan link song / album / artist)');
    let id: number | null = null;
    for (let i = parts.length - 1; i >= 0; i--) if (/^(?:id)?\d+$/i.test(parts[i])) { id = numericId(parts[i]); break; }
    if (!id) throw bad('ID pada URL Apple Music tidak ditemukan');
    return { type, id, country: c };
}

async function lrclib(params: Record<string, string>) {
    const u = new URL(LYRICS_URL);
    for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
    const j = await getJson(u);
    return Array.isArray(j) ? j : [];
}

// /search/applemusic?q=about you&type=song|album|artist|all&limit=10&country=ID
const search = wrap(async (req, res) => {
    const query = q(req, 'q', 'query', 'text');
    if (!query) throw bad('Parameter "q" wajib diisi. Contoh: about you');
    const type = (q(req, 'type') || 'song').toLowerCase();
    const entities: Record<string, string> = { song: 'song', track: 'song', album: 'album', artist: 'musicArtist', all: 'song,album,musicArtist' };
    if (!entities[type]) throw bad('Parameter "type" harus song, album, artist, atau all');
    const limit = Math.max(1, Math.min(Math.floor(Number(q(req, 'limit')) || 10), 50));
    const c = country(q(req, 'country'));
    const u = new URL(SEARCH_URL);
    u.searchParams.set('term', query);
    u.searchParams.set('media', 'music');
    u.searchParams.set('entity', entities[type]);
    u.searchParams.set('limit', String(limit));
    u.searchParams.set('country', c);
    const j: any = await getJson(u);
    const results = (Array.isArray(j.results) ? j.results : []).map((i: any) => mapItem(req, i)).filter(Boolean).slice(0, limit);
    return ok(res, { query, type, country: c, total: results.length, results }, results.length ? 'Sukses' : 'Tidak ada hasil');
});

// /search/applemusic/detail?url=https://music.apple.com/...
const detail = wrap(async (req, res) => {
    const url = q(req, 'url', 'link');
    if (!url) throw bad('Parameter "url" wajib diisi (link song / album / artist Apple Music)');
    const p = parseUrl(url);
    const c = q(req, 'country') || p.country || 'ID';
    const result = p.type === 'song' ? await getTrack(req, p.id, c) : p.type === 'album' ? await getAlbum(req, p.id, c) : await getArtist(req, p.id, c, q(req, 'limit'));
    return ok(res, result);
});

// /search/applemusic/track?id=1850019038
const track = wrap(async (req, res) => {
    const id = q(req, 'id', 'track_id');
    if (!id) throw bad('Parameter "id" (Track ID) wajib diisi');
    return ok(res, await getTrack(req, id, q(req, 'country')));
});

// /search/applemusic/album?id=1850018862
const album = wrap(async (req, res) => {
    const id = q(req, 'id', 'album_id');
    if (!id) throw bad('Parameter "id" (Album ID) wajib diisi');
    return ok(res, await getAlbum(req, id, q(req, 'country')));
});

// /search/applemusic/artist?id=542640016&limit=25
const artist = wrap(async (req, res) => {
    const id = q(req, 'id', 'artist_id');
    if (!id) throw bad('Parameter "id" (Artist ID) wajib diisi');
    return ok(res, await getArtist(req, id, q(req, 'country'), q(req, 'limit')));
});

// /search/applemusic/lyrics?q=About You - The 1975
const lyrics = wrap(async (req, res) => {
    const raw = q(req, 'q', 'query', 'title');
    if (!raw) throw bad('Parameter "q" wajib diisi. Format: Judul - Artis (atau judul saja)');
    const parts = raw.split(/\s+[-–—]\s+/).map((s) => s.trim()).filter(Boolean);
    let title = raw, by = '', list: any[] = [];
    if (parts.length >= 2) {
        title = parts[0]; by = parts.slice(1).join(' - ');
        list = await lrclib({ track_name: title, artist_name: by });
        if (!list.length) list = await lrclib({ track_name: by, artist_name: title });
        if (!list.length) list = await lrclib({ q: raw });
    } else list = await lrclib({ q: raw });
    const it = list.find((e) => e?.syncedLyrics) || list.find((e) => e?.plainLyrics) || list[0];
    if (!it) throw notFound('Lirik tidak ditemukan');
    return ok(res, {
        id: it.id || null,
        title: it.trackName || title,
        artist: it.artistName || by,
        album: it.albumName || '',
        duration: it.duration || 0,
        instrumental: Boolean(it.instrumental),
        mode: it.syncedLyrics ? 'synced' : it.plainLyrics ? 'plain' : 'instrumental',
        plain_lyrics: it.plainLyrics || '',
        synced_lyrics: it.syncedLyrics || ''
    });
});

export const applemusicRoutes: Record<string, Handler> = {
    'applemusic': search,
    'applemusic/detail': detail,
    'applemusic/track': track,
    'applemusic/album': album,
    'applemusic/artist': artist,
    'applemusic/lyrics': lyrics
};
