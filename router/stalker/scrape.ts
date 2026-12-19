/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint stalker pindahan dari github.com/pam873853-source/Scrape (scrape/stalker)
 * Versi bot memanggil API pihak ketiga; di sini data diambil langsung oleh server Ayaka.
 */
import axios from 'axios';
import { ok, fail, q, wrap, bad, proxy, UA } from '../_ayaka';

const user = (req: any, ex: string) => {
    const u = q(req, 'username', 'user', 'q').replace(/^@/, '').replace(/^https?:\/\/[^/]+\/@?/, '').split(/[/?#]/)[0].trim();
    if (!u) throw bad(`Parameter 'username' wajib diisi. Contoh: ${ex}`);
    return u;
};

// ---------- GitHub ----------
export const stalkerGithub = wrap(async (req, res) => {
    const username = user(req, 'torvalds');
    const H = { 'User-Agent': 'AyakaSync-API', Accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) };
    let r;
    try { r = await axios.get(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers: H, timeout: 15000 }); } catch (e: any) {
        if (e?.response?.status === 404) return fail(res, 404, `User GitHub "${username}" tidak ditemukan`);
        throw e;
    }
    const u = r.data;
    let repos: any[] = [];
    try {
        const rr = await axios.get(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=10`, { headers: H, timeout: 15000 });
        repos = rr.data.map((x: any) => ({ name: x.name, description: x.description, language: x.language, stars: x.stargazers_count, forks: x.forks_count, url: x.html_url, updated_at: x.updated_at }));
    } catch { /* opsional */ }
    return ok(res, {
        username: u.login, id: u.id, name: u.name, bio: u.bio, company: u.company, location: u.location, blog: u.blog, email: u.email,
        twitter: u.twitter_username, type: u.type, avatar: proxy(req, u.avatar_url), url: u.html_url,
        public_repos: u.public_repos, public_gists: u.public_gists, followers: u.followers, following: u.following,
        created_at: u.created_at, updated_at: u.updated_at, recent_repos: repos
    });
});

// ---------- TikTok ----------
async function tiktokPage(username: string) {
    const r = await axios.get(`https://www.tiktok.com/@${encodeURIComponent(username)}?lang=id-ID`, { timeout: 20000, headers: { 'User-Agent': UA, 'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8' } });
    const m = String(r.data).match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
    if (!m) throw new Error('Data profil TikTok tidak ditemukan');
    const d = JSON.parse(m[1])?.__DEFAULT_SCOPE__?.['webapp.user-detail'];
    if (!d?.userInfo?.user?.uniqueId) { const e: any = new Error(`User TikTok "${username}" tidak ditemukan`); e.notFound = true; throw e; }
    return d.userInfo;
}
export const stalkerTiktok = wrap(async (req, res) => {
    const username = user(req, 'tiktok');
    let info;
    try { info = await tiktokPage(username); } catch (e: any) { if (e.notFound) return fail(res, 404, e.message); throw e; }
    const u = info.user, s = info.stats || {};
    return ok(res, {
        id: u.id, username: u.uniqueId, nickname: u.nickname, bio: u.signature, verified: !!u.verified, private: !!u.privateAccount,
        region: u.region || '', language: u.language || '', avatar: proxy(req, u.avatarLarger || u.avatarMedium, 'https://www.tiktok.com/'),
        bio_link: u.bioLink?.link || '', created_at: u.createTime ? new Date(u.createTime * 1000).toISOString() : null,
        followers: s.followerCount, following: s.followingCount, likes: s.heartCount ?? s.heart, videos: s.videoCount, friends: s.friendCount,
        url: `https://www.tiktok.com/@${u.uniqueId}`
    });
});
