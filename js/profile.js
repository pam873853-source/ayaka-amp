// =======================================================
// PROFIL: ganti nama, foto profil & foto sampul (tersimpan di server)
// - Foto sampul disimpan di kolom users.cover, disinkronkan via `coverVer`
//   dengan cara yang sama seperti foto profil (real-time, tidak hilang saat refresh).
// - Foto disimpan di kolom users.avatar (Neon), jadi tidak hilang saat refresh
//   dan ikut berubah di semua perangkat yang login dengan akun yang sama.
// - Heartbeat sesi (tiap 5 dtk) hanya membawa `avatarVer`; foto diunduh ulang
//   hanya bila versinya berubah, lalu di-cache di localStorage untuk tampil instan.
// =======================================================
import { showToast, appendTerminalLog } from './utils.js';
import { neonDb } from './neon-client.js';
import { userAccountState, onAccountChange, applyServerUser } from './user-session.js';

const CACHE_KEY = 'ayaka_avatar_v1';
const SIZE = 256;
const $ = id => document.getElementById(id);

let cache = readCache();
let fetching = null;
let busy = false;

function readCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch (e) { return null; }
}
function writeCache(c) {
    cache = c;
    try { c ? localStorage.setItem(CACHE_KEY, JSON.stringify(c)) : localStorage.removeItem(CACHE_KEY); } catch (e) {}
}

function currentAvatar() {
    if (!userAccountState.isLoggedIn || !cache || cache.userId !== userAccountState.userId) return null;
    return cache.data || null;
}

export function renderAvatar() {
    const el = $('profile-avatar');
    if (!el) return;
    const data = currentAvatar();
    if (data) {
        let img = el.querySelector('img');
        if (!img) { el.textContent = ''; img = document.createElement('img'); img.alt = 'Foto profil'; el.appendChild(img); }
        if (img.getAttribute('src') !== data) img.src = data;
    } else {
        el.textContent = userAccountState.isLoggedIn ? (userAccountState.username || '?').charAt(0).toUpperCase() : '?';
    }
    const logged = userAccountState.isLoggedIn;
    $('btn-avatar-change')?.classList.toggle('hidden', !logged);
    $('profile-edit-box')?.classList.toggle('hidden', !logged);
    const rm = $('btn-avatar-remove'); if (rm) rm.disabled = !data || busy;
    const nameInput = $('profile-name-input');
    if (nameInput && document.activeElement !== nameInput && !nameInput.dataset.dirty) nameInput.value = logged ? userAccountState.username : '';
}
window.__ayakaRenderAvatar = renderAvatar;

// Sinkron dengan server bila versi foto berubah (mis. diganti dari HP lain)
async function syncAvatar() {
    if (!userAccountState.isLoggedIn) {
        if (cache) writeCache(null); // logout / sesi dicabut → jangan tinggalkan foto di perangkat
        renderAvatar();
        return;
    }
    const ver = userAccountState.avatarVer || 0;
    const fresh = cache && cache.userId === userAccountState.userId && cache.ver === ver;
    if (fresh || busy) return renderAvatar();
    if (!ver) { writeCache({ userId: userAccountState.userId, ver: 0, data: null }); return renderAvatar(); }
    if (fetching) return;
    fetching = neonDb.getAvatar()
        .then(r => { writeCache({ userId: userAccountState.userId, ver: r.avatarVer || ver, data: r.avatar || null }); renderAvatar(); })
        .catch(() => {})
        .finally(() => { fetching = null; });
}
onAccountChange(syncAvatar);

// ---------- Kompres gambar → data URL persegi 256px ----------
function loadImage(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('File bukan gambar yang valid')); };
        img.src = url;
    });
}
async function toAvatarDataUrl(file) {
    const img = await loadImage(file);
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    if (!side) throw new Error('Ukuran gambar tidak valid');
    const sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2;
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, side, side, 0, 0, SIZE, SIZE);
    let out = c.toDataURL('image/webp', 0.85);
    if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', 0.85);
    for (let q = 0.75; out.length > 280 * 1024 && q >= 0.4; q -= 0.15) out = c.toDataURL('image/jpeg', q);
    return out;
}

function setBusy(on, label) {
    busy = on;
    $('avatar-uploading')?.classList.toggle('hidden', !on);
    const st = $('profile-save-state');
    if (st) st.textContent = label || (on ? 'Menyimpan…' : 'Tersimpan di server');
    renderAvatar();
}

async function saveAvatar(data) {
    const prev = cache;
    // tampilkan langsung (optimistis), kembalikan bila gagal
    writeCache({ userId: userAccountState.userId, ver: -1, data });
    setBusy(true, 'Mengunggah foto…');
    try {
        const r = await neonDb.updateProfile({ avatar: data });
        writeCache({ userId: r.user.userId, ver: r.user.avatarVer, data: r.avatar });
        applyServerUser(r.user);
        setBusy(false);
        return true;
    } catch (e) {
        writeCache(prev);
        setBusy(false, 'Gagal menyimpan');
        throw e;
    }
}

window.openAvatarPicker = function() {
    if (!userAccountState.isLoggedIn) { showToast('Login dulu untuk mengganti foto profil.', 'warn'); return; }
    if (busy) return;
    $('avatar-file-input')?.click();
};

window.handleAvatarFile = async function(input) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!/^image\//.test(file.type)) { showToast('Pilih file gambar (JPG, PNG, atau WebP).', 'warn'); return; }
    if (file.size > 10 * 1024 * 1024) { showToast('Ukuran gambar maksimal 10 MB.', 'warn'); return; }
    try {
        const data = await toAvatarDataUrl(file);
        await saveAvatar(data);
        appendTerminalLog('Foto profil diperbarui & disinkronkan ke server.', 'success');
        showToast('Foto profil berhasil diganti.', 'success');
    } catch (e) {
        showToast('Gagal mengganti foto: ' + e.message, 'error');
    }
};

window.removeAvatar = async function() {
    if (!currentAvatar() || busy) return;
    const ok = await window.showConfirm('Foto profil akan dihapus dari semua perangkat.', { title: 'Hapus foto profil?', okText: 'Hapus', danger: true });
    if (!ok) return;
    try { await saveAvatar(null); showToast('Foto profil dihapus.', 'info'); }
    catch (e) { showToast('Gagal menghapus foto: ' + e.message, 'error'); }
};

window.saveProfileName = async function(e) {
    e?.preventDefault();
    const input = $('profile-name-input');
    const name = (input?.value || '').trim().replace(/\s+/g, ' ');
    if (name.length < 2) { showToast('Nama minimal 2 karakter.', 'warn'); return; }
    if (name === userAccountState.username) { showToast('Nama tidak berubah.', 'info'); return; }
    const btn = $('btn-save-name'); const old = btn?.innerHTML;
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i>'; }
    setBusy(true, 'Menyimpan nama…');
    try {
        const r = await neonDb.updateProfile({ username: name });
        if (input) delete input.dataset.dirty;
        busy = false;
        applyServerUser(r.user);
        setBusy(false);
        appendTerminalLog(`Nama profil diganti menjadi ${r.user.username}.`, 'success');
        showToast('Nama profil berhasil disimpan.', 'success');
    } catch (err) {
        setBusy(false, 'Gagal menyimpan');
        showToast('Gagal menyimpan nama: ' + err.message, 'error');
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = old; }
    }
};

// =======================================================
// FOTO SAMPUL (cover) — disimpan di users.cover (Neon)
// =======================================================
const COVER_KEY = 'ayaka_cover_v1';
const COVER_W = 1200, COVER_H = 560;
let coverCache = (() => { try { return JSON.parse(localStorage.getItem(COVER_KEY) || 'null'); } catch (e) { return null; } })();
let coverFetching = null;
let coverBusy = false;

function writeCover(c) {
    coverCache = c;
    try { c ? localStorage.setItem(COVER_KEY, JSON.stringify(c)) : localStorage.removeItem(COVER_KEY); }
    catch (e) { try { localStorage.removeItem(COVER_KEY); } catch (_) {} } // kuota penuh → tetap tampil dari memori
}
function currentCover() {
    if (!userAccountState.isLoggedIn || !coverCache || coverCache.userId !== userAccountState.userId) return null;
    return coverCache.data || null;
}

export function renderCover() {
    const el = $('profile-cover');
    if (!el) return;
    const data = currentCover();
    let img = el.querySelector(':scope > img.cover-img');
    if (data) {
        if (!img) { img = document.createElement('img'); img.className = 'cover-img'; img.alt = 'Foto sampul'; img.decoding = 'async'; el.insertBefore(img, el.firstChild); }
        if (img.getAttribute('src') !== data) img.src = data;
    } else if (img) img.remove();
    el.classList.toggle('has-img', !!data);
    const logged = userAccountState.isLoggedIn;
    $('btn-cover-change')?.classList.toggle('hidden', !logged || coverBusy);
    $('cover-uploading')?.classList.toggle('hidden', !coverBusy);
    const rm = $('btn-cover-remove'); if (rm) rm.disabled = !data || coverBusy;
}
window.__ayakaRenderCover = renderCover;

// Sinkron dengan server bila versi sampul berubah (mis. diganti dari HP lain)
async function syncCover() {
    if (!userAccountState.isLoggedIn) {
        if (coverCache) writeCover(null);
        return renderCover();
    }
    const ver = userAccountState.coverVer || 0;
    const fresh = coverCache && coverCache.userId === userAccountState.userId && coverCache.ver === ver;
    if (fresh || coverBusy) return renderCover();
    if (!ver) { writeCover({ userId: userAccountState.userId, ver: 0, data: null }); return renderCover(); }
    if (coverFetching) return;
    coverFetching = neonDb.getCover()
        .then(r => { writeCover({ userId: userAccountState.userId, ver: r.coverVer || ver, data: r.cover || null }); renderCover(); })
        .catch(() => {})
        .finally(() => { coverFetching = null; });
}
onAccountChange(syncCover);

// Potong tengah ke rasio ~2:1 lalu kompres (WebP → JPEG fallback) ≤ ~650 KB
async function toCoverDataUrl(file) {
    const img = await loadImage(file);
    const iw = img.naturalWidth, ih = img.naturalHeight;
    if (!iw || !ih) throw new Error('Ukuran gambar tidak valid');
    const ratio = COVER_W / COVER_H;
    let sw = iw, sh = iw / ratio;
    if (sh > ih) { sh = ih; sw = ih * ratio; }
    const sx = (iw - sw) / 2, sy = (ih - sh) / 2;
    const c = document.createElement('canvas');
    c.width = COVER_W; c.height = COVER_H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, COVER_W, COVER_H);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, COVER_W, COVER_H);
    let out = c.toDataURL('image/webp', 0.82);
    if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', 0.82);
    for (let q = 0.7; out.length > 650 * 1024 && q >= 0.35; q -= 0.12) out = c.toDataURL('image/jpeg', q);
    if (out.length > 650 * 1024) throw new Error('Gambar terlalu detail, coba foto lain');
    return out;
}

function setCoverBusy(on, label) {
    coverBusy = on;
    const st = $('profile-save-state');
    if (st) st.textContent = label || (on ? 'Menyimpan…' : 'Tersimpan di server');
    renderCover();
}

async function saveCover(data) {
    const prev = coverCache;
    writeCover({ userId: userAccountState.userId, ver: -1, data }); // tampil langsung (optimistis)
    setCoverBusy(true, data ? 'Mengunggah sampul…' : 'Menghapus sampul…');
    try {
        const r = await neonDb.updateProfile({ cover: data });
        writeCover({ userId: r.user.userId, ver: r.user.coverVer, data: r.cover });
        applyServerUser(r.user);
        setCoverBusy(false);
        return true;
    } catch (e) {
        writeCover(prev);
        setCoverBusy(false, 'Gagal menyimpan');
        throw e;
    }
}

window.openCoverPicker = function() {
    if (!userAccountState.isLoggedIn) { showToast('Login dulu untuk mengganti foto sampul.', 'warn'); return; }
    if (coverBusy) return;
    $('cover-file-input')?.click();
};

window.handleCoverFile = async function(input) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!/^image\//.test(file.type)) { showToast('Pilih file gambar (JPG, PNG, atau WebP).', 'warn'); return; }
    if (file.size > 10 * 1024 * 1024) { showToast('Ukuran gambar maksimal 10 MB.', 'warn'); return; }
    try {
        const data = await toCoverDataUrl(file);
        await saveCover(data);
        appendTerminalLog('Foto sampul diperbarui & disinkronkan ke server.', 'success');
        showToast('Foto sampul berhasil diganti.', 'success');
    } catch (e) {
        showToast('Gagal mengganti sampul: ' + e.message, 'error');
    }
};

window.removeCover = async function() {
    if (!currentCover() || coverBusy) return;
    const ok = await window.showConfirm('Foto sampul akan dihapus dari semua perangkat.', { title: 'Hapus foto sampul?', okText: 'Hapus', danger: true });
    if (!ok) return;
    try { await saveCover(null); showToast('Foto sampul dihapus.', 'info'); }
    catch (e) { showToast('Gagal menghapus sampul: ' + e.message, 'error'); }
};

// ---------- Custom Order ID ----------
const DEFAULT_ORDER_PREFIX = 'GPA';
const COID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{1,23}$/;
export function renderCoid() {
    const box = $('coid-box'); if (!box) return;
    const logged = userAccountState.isLoggedIn;
    box.classList.toggle('hidden', !logged);
    if (!logged) return;
    const allowed = !!userAccountState.customOrderIdAllowed;
    const input = $('coid-input'), btn = $('btn-save-coid');
    if (input) {
        input.disabled = !allowed;
        if (document.activeElement !== input && !input.dataset.dirty) input.value = userAccountState.customOrderId || '';
    }
    if (btn) btn.disabled = !allowed;
    const badge = $('coid-badge');
    if (badge) {
        badge.textContent = allowed ? 'Aktif' : 'Terkunci';
        badge.className = 'text-[9px] font-black uppercase border border-black px-1.5 py-0.5 rounded ' + (allowed ? 'bg-emerald-300' : 'bg-zinc-200');
    }
    const prefix = (allowed && userAccountState.customOrderId) ? userAccountState.customOrderId : DEFAULT_ORDER_PREFIX;
    if ($('coid-preview')) $('coid-preview').textContent = `${prefix}-48213`;
    const note = $('coid-note');
    if (note) note.textContent = allowed
        ? 'Fitur aktif. Awalan ini dipakai saat aktivasi premium lewat website maupun REST API.'
        : 'Fitur ini khusus akun yang sudah membeli akses atau limit (Tambah Limit, Plan Pro, atau Plan Enterprise). Akun member biasa memakai Order ID default.';
}
window.__ayakaRenderCoid = renderCoid;

window.saveCustomOrderId = async function(e) {
    e?.preventDefault();
    if (!userAccountState.customOrderIdAllowed) { showToast('Custom Order ID terbuka setelah membeli Tambah Limit.', 'warn'); return; }
    const input = $('coid-input');
    const v = (input?.value || '').trim().toUpperCase();
    if (v && !COID_RE.test(v)) { showToast('Order ID 2-24 karakter: huruf, angka, titik, strip, atau garis bawah.', 'warn'); return; }
    const btn = $('btn-save-coid'); const old = btn?.innerHTML;
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i>'; }
    try {
        const r = await neonDb.updateProfile({ customOrderId: v });
        if (input) delete input.dataset.dirty;
        applyServerUser(r.user);
        showToast(v ? `Custom Order ID disimpan: ${r.user.customOrderId}-48213` : 'Order ID kembali ke default.', 'success');
    } catch (err) {
        showToast('Gagal menyimpan Order ID: ' + err.message, 'error');
    } finally {
        if (btn) { btn.disabled = !userAccountState.customOrderIdAllowed; btn.innerHTML = old; }
        renderCoid();
    }
};

document.addEventListener('input', e => {
    if (e.target?.id === 'profile-name-input') e.target.dataset.dirty = '1';
    if (e.target?.id === 'coid-input') { e.target.dataset.dirty = '1'; const v = e.target.value.trim().toUpperCase(); const p = $('coid-preview'); if (p) p.textContent = `${v || DEFAULT_ORDER_PREFIX}-48213`; }
});
renderCoid();
renderAvatar();
renderCover();
