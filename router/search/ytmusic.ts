/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Musicaly Scraper
 * Creator : AyakaSync
 * Base : liat la
 * Saluran : https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note : Minimal rispek jing, jangan cuma ambil hasilnya doang su, bantu foll ch kek
 * DO NOT REMOVE THIS WM
 */
import { Request, Response } from '../_types';

const YT_KEY = 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8';
const REMIX = { clientName: 'WEB_REMIX', clientVersion: '1.20240101.00.00' };

const fail = (res: Response, code: number, message: string) => res.status(code).json({ status: false, message });

function getRunsText(r: any) { return Array.isArray(r) ? r.map((x: any) => x.text || '').join('') : ''; }

function toHDThumb(url?: string, videoId?: string) {
    if (!url && videoId) return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    if (!url) return '';
    let h = String(url);
    if (h.includes('googleusercontent.com') || h.includes('ggpht.com') || h.includes('ytimg.com')) {
        if (/=w\d+-h\d+/i.test(h)) h = h.replace(/=w\d+-h\d+[^?#]*/i, '=w800-h800-l90-rj');
        else if (/=s\d+/i.test(h)) h = h.replace(/=s\d+[^?#]*/i, '=s800-c-k-c0x00ffffff-no-rj');
        else if (/=w\d+/i.test(h)) h = h.replace(/=w\d+[^?#]*/i, '=w800-h800-l90-rj');
    }
    if (h.includes('i.ytimg.com/vi/') || h.includes('img.youtube.com/vi/')) {
        h = h.split('?')[0].replace(/(hqdefault|mqdefault|sddefault|default)\.jpg/i, 'hqdefault.jpg');
    }
    return h;
}

function txThumbs(arr: any[], vid?: string) {
    if (!Array.isArray(arr) || !arr.length) return vid ? [{ url: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` }] : [];
    return arr.map(t => ({ ...t, url: toHDThumb(t.url, vid) }));
}

function findAll(obj: any, key: string, out: any[] = []) {
    if (!obj || typeof obj !== 'object') return out;
    if (Object.prototype.hasOwnProperty.call(obj, key)) out.push(obj[key]);
    for (const v of Object.values(obj)) if (typeof v === 'object') findAll(v, key, out);
    return out;
}

async function postJson(url: string, body: any, ua = 'Mozilla/5.0') {
    const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': ua, Origin: 'https://music.youtube.com' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000)
    });
    if (!r.ok) throw new Error(`YouTube Music HTTP ${r.status}`);
    return r.json();
}

async function getJson(url: string, ms = 3500) {
    try {
        const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(ms) });
        if (!r.ok) return null;
        return await r.json();
    } catch { return null; }
}

function ytmSearch(query: string, type: string) {
    return postJson('https://music.youtube.com/youtubei/v1/search?prettyPrint=false', {
        context: { client: { ...REMIX, hl: 'id', gl: 'ID' } },
        query,
        ...(type === 'songs' ? { params: 'EgWKAQIIAWoSEAQQAxAFEAkQChAVEBAQERAO' } : {}),
        ...(type === 'artists' ? { params: 'EgWKAQIgAWoKEAoQCRADEAA=' } : {})
    });
}

const twoRow = (item: any) => {
    const flex = !!item.flexColumns;
    return {
        bid: item?.navigationEndpoint?.browseEndpoint?.browseId || item?.title?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId || '',
        title: flex ? getRunsText(item.flexColumns[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs) : getRunsText(item.title?.runs),
        sub: flex ? getRunsText(item.flexColumns[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs) : getRunsText(item.subtitle?.runs),
        thumb: toHDThumb((flex ? (item.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || []) : (item.thumbnailRenderer?.musicThumbnailRenderer?.thumbnail?.thumbnails || [])).at(-1)?.url)
    };
};

async function doSearch(query: string, type = 'all') {
    const urlVid = (query.match(/[?&]v=([^&]+)/) || query.match(/youtu\.be\/([^?]+)/))?.[1] || '';
    if (urlVid && (type === 'all' || type === 'songs')) {
        try {
            const d: any = await postJson('https://music.youtube.com/youtubei/v1/next?prettyPrint=false', { context: { client: { ...REMIX, hl: 'id', gl: 'ID' } }, videoId: urlVid });
            const item = d?.contents?.singleColumnMusicWatchNextResultsRenderer?.tabbedRenderer?.watchNextTabbedResultsRenderer?.tabs?.[0]?.tabRenderer?.content?.musicQueueRenderer?.content?.playlistPanelRenderer?.contents?.[0]?.playlistPanelVideoRenderer;
            if (item && item.videoId === urlVid) {
                const dur = getRunsText(item.lengthText?.runs || []);
                const m = dur.match(/(\d+):(\d+)/);
                return { query, totalSongs: 1, songs: [{ title: getRunsText(item.title?.runs || []), videoId: urlVid, thumbnail: toHDThumb((item.thumbnail?.thumbnails || []).at(-1)?.url, urlVid), url: `https://music.youtube.com/watch?v=${urlVid}`, artist: getRunsText(item.longBylineText?.runs || []), artistId: '', album: '', albumId: '', duration: m ? `${m[1]}.${m[2]}` : dur }], albums: [], playlists: [], artists: [] };
            }
        } catch {}
    }

    const tasks: Promise<{ t: string; d: any }>[] = [];
    if (type === 'all' || type === 'songs') tasks.push(ytmSearch(query, 'songs').then(d => ({ t: 'songs', d })));
    if (type === 'all' || type === 'playlists') tasks.push(ytmSearch(query, 'playlists').then(d => ({ t: 'playlists', d })));
    if (type === 'all' || type === 'artists') tasks.push(ytmSearch(query, 'artists').then(d => ({ t: 'artists', d })));
    const results = await Promise.all(tasks);

    const songs: any[] = [], albums: any[] = [], playlists: any[] = [], artists: any[] = [];
    for (const { t, d } of results) {
        const items: any[] = [];
        findAll(d, 'musicResponsiveListItemRenderer', items);
        findAll(d, 'musicTwoRowItemRenderer', items);

        if (t === 'playlists') {
            const seen: Record<string, boolean> = {};
            for (const item of items) {
                const { bid, title, sub, thumb } = twoRow(item);
                if (!bid || seen[bid]) continue;
                seen[bid] = true;
                const m = sub.match(/^(Album|Single|EP)\s*[•]\s*(.+?)\s*[•]\s*(\d{4})/i);
                if (m) albums.push({ id: bid, title, artist: m[2].trim(), albumType: m[1], year: m[3], cover: thumb });
                else if (sub.toLowerCase().includes('playlist')) playlists.push({ id: bid, title, artist: sub, cover: thumb });
            }
        } else if (t === 'artists') {
            const seen: Record<string, boolean> = {};
            for (const item of items) {
                const { bid, title, sub, thumb } = twoRow(item);
                if (!bid || seen[bid]) continue;
                seen[bid] = true;
                if (/artist|monthly|pendengar|audiens|subscriber/i.test(sub)) artists.push({ id: bid, title, artist: sub, cover: thumb });
            }
            const ql = query.toLowerCase().trim();
            artists.sort((a, b) => {
                const am = a.title.toLowerCase().trim() === ql, bm = b.title.toLowerCase().trim() === ql;
                return am && !bm ? -1 : bm && !am ? 1 : 0;
            });
        } else {
            for (const sec of findAll(d, 'sectionListRenderer', []).flatMap((s: any) => s.contents || [])) {
                for (const item of (sec?.musicShelfRenderer?.contents || sec?.itemSectionRenderer?.contents || [])) {
                    const r = item?.musicResponsiveListItemRenderer;
                    if (!r) continue;
                    const cols = r.flexColumns || [];
                    const title = getRunsText(cols[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs);
                    const subRuns = cols[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
                    if ((subRuns[0]?.text || '') === 'Video') continue;
                    const videoId = r?.playlistItemData?.videoId || '';
                    if (!videoId) continue;
                    let artist = '', artistId = '', album = '', albumId = '', duration = '';
                    for (const run of subRuns) {
                        const bid = run?.navigationEndpoint?.browseEndpoint?.browseId || '';
                        if (bid.startsWith('UC')) { artist = run.text; artistId = bid; }
                        else if (bid.startsWith('MPRE')) { album = run.text; albumId = bid; }
                    }
                    const acc = cols[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.accessibility?.accessibilityData?.label || '';
                    const dm = acc.match(/(\d+)\s*(?:menit|min)\s*(?:(\d+)\s*(?:detik|det))?/);
                    if (dm) duration = `${dm[1]}.${(dm[2] || '00').padStart(2, '0')}`;
                    else { const lr = subRuns.map((x: any) => x.text).find((x: string) => /^\d+:\d{2}$/.test(x)); if (lr) duration = lr.replace(':', '.'); }
                    const thumbs = r?.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || [];
                    songs.push({ title, videoId, thumbnail: toHDThumb(thumbs.at(-1)?.url, videoId), url: `https://music.youtube.com/watch?v=${videoId}`, artist: artist || subRuns[1]?.text || '', artistId, album, albumId, duration });
                }
            }
        }
    }
    return { query, totalSongs: songs.length, songs, albums, playlists, artists };
}

async function doAlbum(id: string) {
    let browseId = id;
    if (!browseId.startsWith('VL') && browseId.startsWith('PL')) browseId = 'VL' + browseId;
    const isPlaylist = browseId.startsWith('VL');
    const host = isPlaylist ? 'youtubei.googleapis.com' : 'music.youtube.com';
    const data: any = await postJson(`https://${host}/youtubei/v1/browse?key=${YT_KEY}`, {
        context: { client: { clientName: isPlaylist ? 'WEB' : 'WEB_REMIX', clientVersion: isPlaylist ? '2.20240726.00.00' : '1.20240101.00.00', hl: 'en', gl: 'ID' } },
        browseId
    }, 'Mozilla/5.0 Chrome/131.0.0.0');

    let title = 'Unknown', description = '', thumbnails: any[] = [];
    const songs: any[] = [];
    if (isPlaylist) {
        const sb = findAll(data, 'playlistSidebarPrimaryInfoRenderer')[0];
        if (sb) {
            title = sb.title?.runs?.[0]?.text || 'Unknown';
            description = getRunsText(sb.description?.runs || []);
            const th = sb.thumbnailRenderer?.playlistVideoThumbnailRenderer?.thumbnail?.thumbnails || [];
            thumbnails = th.length ? [{ url: th.at(-1).url.split('?')[0] }] : [];
        }
        for (const lock of findAll(data, 'lockupViewModel')) {
            const videoId = lock.contentId || '';
            if (!videoId || songs.find(s => s.videoId === videoId)) continue;
            const meta = lock.metadata?.lockupMetadataViewModel;
            const rows = meta?.metadata?.contentMetadataViewModel?.metadataRows || [];
            const sources = lock.contentImage?.thumbnailViewModel?.image?.sources || [];
            songs.push({ videoId, title: meta?.title?.content || 'Unknown', artist: rows[0]?.metadataParts?.[0]?.text?.content || 'Unknown', artistId: '', duration: '', thumbnails: txThumbs(sources.map((s: any) => ({ url: s.url })), videoId) });
        }
    } else {
        const mf = data?.microformat?.microformatDataRenderer || {};
        title = mf.title || 'Unknown Album';
        description = mf.description || '';
        thumbnails = txThumbs(mf.thumbnail?.thumbnails || []);
        const rh = findAll(data, 'musicResponsiveHeaderRenderer')[0];
        const h = data?.header?.musicDetailHeaderRenderer || {};
        const shelf = (x: any) => x?.musicPlaylistShelfRenderer?.contents || x?.musicShelfRenderer?.contents;
        const items = shelf(data?.contents?.twoColumnBrowseResultsRenderer?.secondaryContents?.sectionListRenderer?.contents?.[0])
            || shelf(data?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer?.content?.sectionListRenderer?.contents?.[0]) || [];
        const albumArtist = getRunsText(rh?.straplineTextOne?.runs || [])
            || getRunsText(h.subtitle?.runs || []).split(' • ').find((x: string) => !['Album', 'Single', 'EP', 'Playlist'].includes(x.trim()) && !/^\d{4}$/.test(x.trim())) || '';
        if (rh) {
            if (title === 'Unknown Album') title = getRunsText(rh.title?.runs || []) || title;
            const rt = rh.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || [];
            if (!thumbnails.length && rt.length) thumbnails = txThumbs([rt.at(-1)]);
        }
        for (const item of items) {
            const i = item.musicResponsiveListItemRenderer;
            const videoId = i?.playlistItemData?.videoId || '';
            if (!videoId) continue;
            const artRuns = i.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
            songs.push({
                videoId,
                title: getRunsText(i.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs),
                artist: getRunsText(artRuns) || albumArtist || 'Unknown Artist',
                artistId: artRuns[0]?.navigationEndpoint?.browseEndpoint?.browseId || rh?.straplineTextOne?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId || '',
                duration: getRunsText(i.fixedColumns?.[0]?.musicResponsiveListItemFixedColumnRenderer?.text?.runs),
                thumbnails: (i.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || []).length ? txThumbs(i.thumbnail.musicThumbnailRenderer.thumbnail.thumbnails, videoId) : thumbnails
            });
        }
        if (!thumbnails.length && songs.length) thumbnails = songs[0].thumbnails || [];
    }
    return { id, title, description, thumbnails, totalSongs: songs.length, songs };
}

async function doArtist(artistId: string) {
    const data: any = await postJson(`https://music.youtube.com/youtubei/v1/browse?key=${YT_KEY}`, {
        context: { client: { ...REMIX, hl: 'en', gl: 'ID' } }, browseId: artistId
    }, 'Mozilla/5.0 Chrome/120.0.0.0');
    const h = data?.header?.musicImmersiveHeaderRenderer || data?.header?.musicVisualHeaderRenderer || {};
    const name = getRunsText(h.title?.runs || []);
    const thumbnails = txThumbs(h.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || []);
    const topSongs: any[] = [], topAlbums: any[] = [], topSingles: any[] = [], topVideos: any[] = [], featuredOn: any[] = [], playlists: any[] = [], similarArtists: any[] = [];
    for (const tab of (data?.contents?.singleColumnBrowseResultsRenderer?.tabs || [])) {
        for (const sec of (tab?.tabRenderer?.content?.sectionListRenderer?.contents || [])) {
            if (sec.musicShelfRenderer) {
                for (const item of sec.musicShelfRenderer.contents || []) {
                    const i = item.musicResponsiveListItemRenderer;
                    if (!i) continue;
                    const videoId = i.playlistItemData?.videoId || '';
                    topSongs.push({ videoId, title: getRunsText(i.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs), artist: getRunsText(i.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs), thumbnails: txThumbs(i.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || [], videoId) });
                }
            }
            if (sec.musicCarouselShelfRenderer) {
                const car = sec.musicCarouselShelfRenderer;
                const ht = getRunsText(car.header?.musicCarouselShelfBasicHeaderRenderer?.title?.runs || []);
                for (const item of car.contents || []) {
                    const it = item.musicTwoRowItemRenderer;
                    if (!it) continue;
                    const vId = it.navigationEndpoint?.watchEndpoint?.videoId || '';
                    const parsed: any = { name: getRunsText(it.title?.runs || []), artist: getRunsText(it.subtitle?.runs || []), browseId: it.navigationEndpoint?.browseEndpoint?.browseId || it.title?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId || '', thumbnails: txThumbs(it.thumbnailRenderer?.musicThumbnailRenderer?.thumbnail?.thumbnails || [], vId) };
                    if (/album/i.test(ht)) topAlbums.push(parsed);
                    else if (/singles|ep/i.test(ht)) topSingles.push(parsed);
                    else if (/video/i.test(ht)) { parsed.videoId = vId; topVideos.push(parsed); }
                    else if (/playlist/i.test(ht)) playlists.push(parsed);
                    else if (/featured/i.test(ht)) featuredOn.push(parsed);
                    else if (/similar|fans/i.test(ht)) similarArtists.push(parsed);
                }
            }
        }
    }
    return { artistId, name, thumbnails, topSongs, topAlbums, topSingles, topVideos, playlists, featuredOn, similarArtists };
}

// ---------- Lirik (lrclib) + terjemahan ----------
function parseSynced(s: string) {
    if (!s) return [];
    const lines: { time: number; text: string }[] = [], p = /\[(\d{2,}):(\d{2})(?:\.(\d{2,3}))?\]\s*(.*)/;
    for (const l of s.split('\n')) {
        const m = l.trim().match(p);
        if (m) {
            const ms = m[3] ? (m[3].length === 3 ? +m[3] / 1000 : +m[3] / 100) : 0;
            lines.push({ time: Math.round((+m[1] * 60 + +m[2] + ms) * 100) / 100, text: m[4].trim() || '• • •' });
        }
    }
    return lines;
}
const parsePlain = (p: string) => (p || '').split('\n').map(t => t.trim()).filter(Boolean).map(t => ({ time: -1, text: t }));
const cleanTitle = (t = '') => t.replace(/[\(\[][^\)\]]*(official|lyric|video|audio|mv|visualizer|music video|hd|4k)[^\)\]]*[\)\]]/gi, '').replace(/\s{2,}/g, ' ').trim();

async function translateLines(lines: any[], tl = 'id') {
    if (!lines.length) return lines;
    const texts = lines.map(l => l.text || '');
    const d: any = await getJson(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${tl}&dt=t&q=${encodeURIComponent(texts.join('\n'))}`, 6000);
    if (d?.[0]) {
        const split = d[0].map((x: any) => x[0]).filter(Boolean).join('').split('\n');
        if (split.length === lines.length) {
            return lines.map((l, i) => { const tr = split[i]?.trim() || ''; return { ...l, translation: tr.toLowerCase() === texts[i].toLowerCase() || texts[i] === '• • •' ? '' : tr }; });
        }
    }
    // Cadangan: MyMemory per baris (dibatasi agar tidak timeout)
    const src = /[\u3040-\u30ff\u4e00-\u9fff]/.test(texts.join('')) ? 'ja' : /[\uac00-\ud7af]/.test(texts.join('')) ? 'ko' : 'autodetect';
    const out: any[] = [];
    for (let i = 0; i < lines.length; i += 8) {
        out.push(...await Promise.all(lines.slice(i, i + 8).map(async (l, j) => {
            const t = texts[i + j];
            if (!t.trim() || t === '• • •' || i >= 80) return { ...l, translation: '' };
            const m: any = await getJson(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(t)}&langpair=${src}|${tl}`, 4000);
            const tr = m?.responseData?.translatedText?.trim() || '';
            return { ...l, translation: tr && !/MYMEMORY WARNING/i.test(tr) && tr.toLowerCase() !== t.toLowerCase() ? tr : '' };
        })));
    }
    return out;
}

async function doLyrics(title: string, artist: string, translate: string) {
    const q = cleanTitle(`${title} ${artist}`.trim());
    const list: any = await getJson(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`, 10000);
    if (!Array.isArray(list) || !list.length) return null;
    const pick = list.find((x: any) => x.syncedLyrics) || list.find((x: any) => x.plainLyrics) || list[0];
    let lines: any[] = pick.syncedLyrics ? parseSynced(pick.syncedLyrics) : parsePlain(pick.plainLyrics || '');
    if (translate) lines = await translateLines(lines, translate);
    return {
        query: q, title: pick.trackName, artist: pick.artistName, album: pick.albumName, duration: pick.duration,
        synced: !!pick.syncedLyrics, instrumental: !!pick.instrumental, translatedTo: translate || null,
        totalLines: lines.length, lines, plainLyrics: pick.plainLyrics || ''
    };
}

// ---------- Handler ----------
// GET /api/v1/search/ytmusic?q=<judul / link youtube>&type=all|songs|playlists|artists
export default async function ytmusicSearch(req: Request, res: Response) {
    const q = String(req.query.q || req.query.query || req.body?.q || '').trim();
    const type = String(req.query.type || req.body?.type || 'all').toLowerCase();
    if (!q) return fail(res, 400, "Parameter 'q' diperlukan.");
    if (!['all', 'songs', 'playlists', 'artists'].includes(type)) return fail(res, 400, "Parameter 'type' harus all, songs, playlists, atau artists");
    try { return res.json({ status: true, result: await doSearch(q, type) }); }
    catch (e: any) { return fail(res, 500, e?.message || 'Gagal mencari di YouTube Music'); }
}

// GET /api/v1/search/ytmusic/album?id=<MPRE... / VL... / PL...>
export async function ytmusicAlbum(req: Request, res: Response) {
    const id = String(req.query.id || req.body?.id || '').trim();
    if (!id) return fail(res, 400, "Parameter 'id' diperlukan (id album / playlist dari hasil search).");
    try {
        const r = await doAlbum(id);
        if (!r.songs.length && r.title.startsWith('Unknown')) return fail(res, 404, 'Album / playlist tidak ditemukan');
        return res.json({ status: true, result: r });
    } catch (e: any) { return fail(res, 500, e?.message || 'Gagal mengambil album'); }
}

// GET /api/v1/search/ytmusic/artist?id=<UC...>
export async function ytmusicArtist(req: Request, res: Response) {
    const id = String(req.query.id || req.body?.id || '').trim();
    if (!id) return fail(res, 400, "Parameter 'id' diperlukan (id artis UC... dari hasil search).");
    try {
        const r = await doArtist(id);
        if (!r.name) return fail(res, 404, 'Artis tidak ditemukan');
        return res.json({ status: true, result: r });
    } catch (e: any) { return fail(res, 500, e?.message || 'Gagal mengambil artis'); }
}

// GET /api/v1/search/ytmusic/lyrics?title=<judul>&artist=<artis>&translate=id
export async function ytmusicLyrics(req: Request, res: Response) {
    const title = String(req.query.title || req.query.q || req.body?.title || '').trim();
    const artist = String(req.query.artist || req.body?.artist || '').trim();
    const translate = String(req.query.translate || req.body?.translate || '').trim().toLowerCase();
    if (!title) return fail(res, 400, "Parameter 'title' diperlukan.");
    if (translate && !/^[a-z]{2}(-[a-z]{2})?$/i.test(translate)) return fail(res, 400, "Parameter 'translate' harus kode bahasa, contoh: id, en, ja");
    try {
        const r = await doLyrics(title, artist, translate);
        if (!r) return fail(res, 404, 'Lirik tidak ditemukan');
        return res.json({ status: true, result: r });
    } catch (e: any) { return fail(res, 500, e?.message || 'Gagal mengambil lirik'); }
}
