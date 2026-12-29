/*
 * Ayaka Motion Rest Api | ayakasync.biz.id
 * ©Ayaka
 * TikTok Stalk V2 (profil lengkap + video publik + ringkasan performa)
 * Scraper: Sinjuganteng — github.com/boswayu77-del/intinyagitu (scrape/stalk-tiktok.js)
 * RestApis: ayakasync.biz.id
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Note: hanya data publik. Data diambil dari halaman profil, embed profil, halaman video,
 *       lalu fallback oEmbed + indeks pencarian bila TikTok menampilkan captcha.
 *       Avatar, cover video, dan cover musik dilewatkan server Ayaka: <baseUrl>/download/proxy?t=...&apikey=...
 */
import { CREATOR, CHANNEL, q, proxy, Handler } from '../_ayaka';
import { Response } from '../_types';
// @ts-ignore modul CommonJS
import tiktok from './_stalk-tiktok.cjs';

const SOURCE = 'https://www.tiktok.com';
const SCRAPER = 'Sinjuganteng';
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 20;
const TIME_LIMIT = 50000;

const fail = (res: Response, code: number, message: string) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, source: SOURCE, message });

function cleanUser(input: string) {
    const v = String(input || '').trim();
    const fromUrl = v.match(/tiktok\.com\/@([^/?#]+)/i)?.[1];
    let u = '';
    try { u = decodeURIComponent(fromUrl || v.replace(/^@/, '')).replace(/\/live$/i, '').trim(); } catch { u = ''; }
    return /^[A-Za-z0-9._-]{1,64}$/.test(u) ? u : '';
}

const px = (req: any, u: any) => (typeof u === 'string' && /^https?:\/\//i.test(u) ? proxy(req, u, SOURCE + '/') : u ?? null);

function mapVideo(req: any, v: any) {
    if (!v) return null;
    return {
        id: v.id,
        type: v.type,
        description: v.description || '',
        created_at: v.createdAt,
        cover: px(req, v.cover),
        duration: v.duration,
        views: v.views,
        likes: v.likes,
        comments: v.comments,
        shares: v.shares,
        saves: v.saves,
        music: v.music ? { id: v.music.id, title: v.music.title, author: v.music.author, cover: px(req, v.music.cover) } : null,
        hashtags: v.hashtags || [],
        url: v.url
    };
}

// GET /api/v1/stalker/tiktok-v2?username=<username / link profil>&limit=<1-20>
const handler: Handler = async (req, res) => {
    const raw = q(req, 'username', 'user', 'url', 'q', 'text');
    if (!raw) return fail(res, 400, "Parameter 'username' wajib diisi. Contoh: tiktok atau https://www.tiktok.com/@tiktok");
    const username = cleanUser(raw);
    if (!username) return fail(res, 400, 'Username TikTok tidak valid');
    const lim = Number(q(req, 'limit') || DEFAULT_LIMIT);
    const limit = Math.min(MAX_LIMIT, Math.max(1, Number.isFinite(lim) ? Math.floor(lim) : DEFAULT_LIMIT));

    let d: any;
    try {
        d = await Promise.race([
            tiktok.stalk(username, { limit }),
            new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('TikTok terlalu lama merespon, coba lagi atau kecilkan limit'), { status: 504 })), TIME_LIMIT))
        ]);
    } catch (e: any) {
        return fail(res, Number(e?.status) || 502, 'Gagal mengambil profil TikTok: ' + (e?.message || e));
    }

    // Akun tidak ditemukan: tidak ada id, statistik, maupun video sama sekali
    if (!d || (!d.id && !d.secUid && d.followers == null && d.likes == null && !(d.videos || []).length)) {
        return fail(res, 404, `Akun TikTok @${username} tidak ditemukan atau tidak bisa diakses`);
    }

    const s = d.summary || {};
    const result = {
        username: d.username,
        nickname: d.nickname,
        id: d.id,
        sec_uid: d.secUid,
        avatar: px(req, d.avatar),
        verified: d.verified,
        private: d.private,
        bio: d.bio || '',
        bio_link: d.bioLink,
        region: d.region,
        followers: d.followers,
        following: d.following,
        likes: d.likes,
        videos: d.videoCount,
        friends: d.friends,
        is_live: d.isLive,
        room_id: d.roomId,
        url: d.url,
        live_url: d.liveUrl,
        summary: {
            sampled_videos: s.sampledVideos ?? 0,
            sampled_totals: s.sampledTotals || null,
            sampled_averages: s.sampledAverages || null,
            engagement_rate_by_views: s.engagementRateByViews ?? null,
            follower_following_ratio: s.followerFollowingRatio ?? null,
            likes_per_follower: s.likesPerFollower ?? null,
            oldest_sampled_video_at: s.oldestSampledVideoAt ?? null,
            newest_sampled_video_at: s.newestSampledVideoAt ?? null,
            top_hashtags: s.topHashtags || [],
            top_music: s.topMusic || [],
            top_video_by_views: mapVideo(req, s.topVideoByViews),
            top_video_by_likes: mapVideo(req, s.topVideoByLikes)
        },
        video_list: (d.videos || []).map((v: any) => mapVideo(req, v)),
        data_sources: d.sources || [],
        note: d.fallbackUsed ? 'Sebagian data dilengkapi dari oEmbed / indeks pencarian, statistik bisa tidak real-time.' : null,
        scraper: SCRAPER,
        timestamp: new Date().toISOString()
    };
    return res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message: 'Sukses', source: SOURCE, result });
};

export const tiktokV2Routes: Record<string, Handler> = { 'tiktok-v2': handler };
