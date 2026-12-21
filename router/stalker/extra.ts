/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint stalker tambahan (padanan /api/stalk BetaBotz): npm, repo GitHub, Roblox, Genshin Impact (Enka.Network).
 */
import axios from 'axios';
import { ok, q, wrap, bad, Handler, UA, proxy } from '../_ayaka';

const need = (req: any, ...n: string[]) => { const v = q(req, ...n); if (!v) throw bad(`Parameter '${n[0]}' wajib diisi`); return v; };

const npm: Handler = wrap(async (req, res) => {
    const name = need(req, 'package', 'q', 'username').toLowerCase();
    const { data: d } = await axios.get('https://registry.npmjs.org/' + name.replace('/', '%2F'), { timeout: 15000 }).catch(e => { if (e.response?.status === 404) throw bad(`Package '${name}' tidak ditemukan`); throw e; });
    let dl: any = null; try { dl = (await axios.get('https://api.npmjs.org/downloads/point/last-week/' + name, { timeout: 10000 })).data.downloads; } catch { }
    const latest = d['dist-tags']?.latest, v = d.versions?.[latest] || {};
    return ok(res, { nama: d.name, deskripsi: d.description, versi_terbaru: latest, total_versi: Object.keys(d.versions || {}).length, lisensi: d.license || v.license, author: d.author?.name || v.author?.name || null, maintainers: (d.maintainers || []).map((m: any) => m.name), keywords: d.keywords || [], homepage: d.homepage || null, repository: d.repository?.url || null, dibuat: d.time?.created, diperbarui: d.time?.modified, download_mingguan: dl, dependencies: Object.keys(v.dependencies || {}), url: 'https://www.npmjs.com/package/' + d.name });
});

const repo: Handler = wrap(async (req, res) => {
    let r = need(req, 'repo', 'q', 'url').replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').split('/').slice(0, 2).join('/');
    if (!/^[\w.-]+\/[\w.-]+$/.test(r)) throw bad("Format 'repo' harus owner/nama, contoh: axios/axios");
    const H = { 'User-Agent': UA, Accept: 'application/vnd.github+json' };
    const { data: d } = await axios.get('https://api.github.com/repos/' + r, { timeout: 15000, headers: H }).catch(e => { if (e.response?.status === 404) throw bad(`Repo '${r}' tidak ditemukan`); throw e; });
    return ok(res, { nama: d.full_name, deskripsi: d.description, owner: d.owner?.login, avatar: d.owner?.avatar_url, url: d.html_url, bahasa: d.language, topik: d.topics || [], stars: d.stargazers_count, forks: d.forks_count, watchers: d.subscribers_count, issues_terbuka: d.open_issues_count, lisensi: d.license?.spdx_id || null, branch_default: d.default_branch, ukuran_kb: d.size, fork: d.fork, arsip: d.archived, dibuat: d.created_at, diperbarui: d.updated_at, push_terakhir: d.pushed_at, clone: d.clone_url });
});

const roblox: Handler = wrap(async (req, res) => {
    const username = need(req, 'username', 'q');
    const { data: u } = await axios.post('https://users.roblox.com/v1/usernames/users', { usernames: [username], excludeBannedUsers: false }, { timeout: 15000 });
    const id = u?.data?.[0]?.id; if (!id) throw bad(`User Roblox '${username}' tidak ditemukan`);
    const get = (url: string) => axios.get(url, { timeout: 15000 }).then(r => r.data).catch(() => null);
    const [info, fr, fo, fg, av] = await Promise.all([
        get(`https://users.roblox.com/v1/users/${id}`), get(`https://friends.roblox.com/v1/users/${id}/friends/count`),
        get(`https://friends.roblox.com/v1/users/${id}/followers/count`), get(`https://friends.roblox.com/v1/users/${id}/followings/count`),
        get(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${id}&size=420x420&format=Png`)]);
    return ok(res, { id, username: info?.name, display_name: info?.displayName, deskripsi: info?.description, dibuat: info?.created, banned: info?.isBanned, verified: info?.hasVerifiedBadge, teman: fr?.count ?? null, followers: fo?.count ?? null, following: fg?.count ?? null, avatar: av?.data?.[0]?.imageUrl || null, profil: `https://www.roblox.com/users/${id}/profile` });
});

const genshin: Handler = wrap(async (req, res) => {
    const uid = need(req, 'uid', 'id').replace(/\D/g, '');
    if (uid.length < 9) throw bad("Parameter 'uid' tidak valid (9-10 digit)");
    const { data } = await axios.get(`https://enka.network/api/uid/${uid}?info`, { timeout: 20000, headers: { 'User-Agent': 'AyakaSync-RestApi/1.0' } }).catch(e => { if (e.response?.status === 404 || e.response?.status === 400) throw bad(`UID ${uid} tidak ditemukan`); throw e; });
    const p = data.playerInfo || {};
    return ok(res, { uid: data.uid, nickname: p.nickname, level: p.level, world_level: p.worldLevel, signature: p.signature || '', achievement: p.finishAchievementNum, spiral_abyss: p.towerFloorIndex ? `${p.towerFloorIndex}-${p.towerLevelIndex}` : null, namecard_id: p.nameCardId, avatar_id: p.profilePicture?.avatarId || null, showcase: (p.showAvatarInfoList || []).map((a: any) => ({ avatar_id: a.avatarId, level: a.level })), region: data.region || null, profil: `https://enka.network/u/${uid}` });
});

export const stalkerExtraRoutes: Record<string, Handler> = { npm, repo, roblox, genshin };
