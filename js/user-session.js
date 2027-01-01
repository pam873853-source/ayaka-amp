import { showToast, appendTerminalLog } from './utils.js';
import { neonDb } from './neon-client.js';

// Durasi: Pro = 1 bulan, Enterprise = 1 tahun (12 bill bulanan). Free tanpa masa aktif.
export const PLAN_CONFIG = {
    none: { name: 'BELUM LOGIN', maxLimit: 0, canBulk: false, months: 0, durationLabel: '-' },
    free: { name: 'FREE', maxLimit: 10, canBulk: false, months: 0, days: 3, durationLabel: 'Starter 3 Hari' },
    pro: { name: 'PRO', maxLimit: 100, daily: true, canBulk: true, months: 1, durationLabel: '1 Bulan' },
    enterprise: { name: 'ENTERPRISE', maxLimit: 200, daily: true, canBulk: true, months: 12, durationLabel: '1 Tahun' },
    max: { name: 'MAX', maxLimit: 1000, daily: true, canBulk: true, months: 1, durationLabel: '1 Bulan' },
    ultimate: { name: 'ULTIMATE', maxLimit: 1000, daily: true, canBulk: true, months: 12, durationLabel: '1 Tahun' },
    addon: { name: 'TAMBAH LIMIT', maxLimit: 15, canBulk: false, months: 0, durationLabel: '24 Jam' }
};

const CACHE_KEY = 'ayaka_user_account_v3';
const POLL_VISIBLE_MS = 5000;
const POLL_HIDDEN_MS = 30000;

// State selalu berasal dari server (tabel users + sessions). localStorage hanya cache tampilan.
export let userAccountState = {
    isLoggedIn: false,
    userId: '',
    username: 'Guest User',
    email: '',
    plan: 'none',
    remainingLimit: 0,
    maxLimit: 0,
    hasClaimedFreePlan: false,
    planStartedAt: null,
    planExpiresAt: null,
    freeTrialStartedAt: null,
    freeTrialEndsAt: null,
    starterClaimedAt: null,
    starterExpiresAt: null,
    starterNextClaimAt: null,
    starterCanClaim: false,
    sessionId: '',
    loginTimestamp: 0,
    lastSyncAt: 0,
    serverOffset: 0,
    devicesOnline: 0,
    devicesTotal: 0,
    syncState: 'idle' // idle | live | offline
};

const listeners = new Set();
export function onAccountChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export const serverNow = () => Date.now() + (userAccountState.serverOffset || 0);

function resetToGuest() {
    Object.assign(userAccountState, {
        isLoggedIn: false, userId: '', username: 'Guest User', email: '', plan: 'none',
        remainingLimit: 0, maxLimit: 0, hasClaimedFreePlan: false, planStartedAt: null, planExpiresAt: null,
        freeTrialStartedAt: null, freeTrialEndsAt: null, sessionId: '', loginTimestamp: 0, devicesOnline: 0, devicesTotal: 0, avatarVer: 0, coverVer: 0,
        baseLimit: 0, addonLimit: 0, addonTotal: 0, addonExpiresAt: null, dailyLimit: null, nextResetAt: null, customOrderId: null, customOrderIdAllowed: false,
        starterClaimedAt: null, starterExpiresAt: null, starterNextClaimAt: null, starterCanClaim: false
    });
}

// Terapkan payload `me` / `login` dari server
export function applyServerAccount(p) {
    if (!p) return;
    if (p.serverTime) userAccountState.serverOffset = p.serverTime - Date.now();
    if (!p.loggedIn || !p.user) { resetToGuest(); saveUserState(); return; }
    const u = p.user;
    Object.assign(userAccountState, {
        isLoggedIn: true,
        userId: u.userId, username: u.username, email: u.email,
        plan: u.plan || 'free', remainingLimit: u.remainingLimit, maxLimit: u.maxLimit,
        hasClaimedFreePlan: u.hasClaimedFree, planStartedAt: u.planStartedAt, planExpiresAt: u.planExpiresAt,
        ...(u.freeTrialEndsAt !== undefined ? { freeTrialStartedAt: u.freeTrialStartedAt, freeTrialEndsAt: u.freeTrialEndsAt } : {}),
        avatarVer: u.avatarVer || 0,
        coverVer: u.coverVer || 0,
        baseLimit: u.baseLimit ?? u.remainingLimit, addonLimit: u.addonLimit || 0, addonTotal: u.addonTotal || 0,
        addonExpiresAt: u.addonExpiresAt || null, dailyLimit: u.dailyLimit || null, nextResetAt: u.nextResetAt || null,
        customOrderId: u.customOrderId || null, customOrderIdAllowed: !!u.customOrderIdAllowed,
        ...(u.starterCanClaim !== undefined ? {
            starterClaimedAt: u.starterClaimedAt || null, starterExpiresAt: u.starterExpiresAt || null,
            starterNextClaimAt: u.starterNextClaimAt || null, starterCanClaim: !!u.starterCanClaim
        } : {})
    });
    if (p.session) {
        userAccountState.sessionId = p.session.sessionId;
        userAccountState.loginTimestamp = p.session.loginAt;
    }
    if (p.devices) {
        userAccountState.devicesOnline = p.devices.online;
        userAccountState.devicesTotal = p.devices.total;
    }
    userAccountState.lastSyncAt = Date.now();
    userAccountState.syncState = 'live';
    saveUserState();
}

// Update sebagian data user (dari respon consumeLimit / claimOrder / redeem)
export function applyServerUser(u) {
    if (!u) return;
    applyServerAccount({
        loggedIn: true, user: u,
        session: { sessionId: userAccountState.sessionId, loginAt: userAccountState.loginTimestamp },
        devices: { online: userAccountState.devicesOnline, total: userAccountState.devicesTotal }
    });
}

export function loadUserState() {
    // Tampilkan cache dulu supaya UI tidak kosong, lalu validasi ke server
    try {
        const saved = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
        if (saved && saved.isLoggedIn) Object.assign(userAccountState, saved, { syncState: 'idle' });
        localStorage.removeItem('ayaka_user_account_v2'); // sesi simulasi lama tidak dipakai lagi
    } catch (e) {}
    refreshPlanAndProfileUI();
    refreshSessionNow();
    startSessionPolling();
}

export function saveUserState() {
    try {
        const { syncState, ...rest } = userAccountState;
        localStorage.setItem(CACHE_KEY, JSON.stringify(rest));
    } catch (e) {}
    refreshPlanAndProfileUI();
    listeners.forEach(fn => { try { fn(userAccountState); } catch (e) {} });
}

// Kompatibilitas: plan/limit tidak lagi dikirim dari browser
export async function syncUserToDB() { return refreshSessionNow(); }

// ---------------- Heartbeat real-time ----------------
let pollTimer = null;
let inFlight = null;
export function refreshSessionNow() {
    if (inFlight) return inFlight;
    inFlight = (async () => {
        try {
            const p = await neonDb.me();
            const wasLoggedIn = userAccountState.isLoggedIn;
            const prevPlan = userAccountState.plan;
            applyServerAccount(p);
            if (wasLoggedIn && !p.loggedIn) {
                const why = p.reason === 'revoked' ? 'Sesi ini dikeluarkan dari perangkat lain.'
                    : p.reason === 'logout_all' ? 'Semua sesi akun ini sudah dikeluarkan.'
                    : p.reason === 'expired' ? 'Sesi login kedaluwarsa.' : 'Sesi login berakhir.';
                showToast(`${why} Silakan login lagi.`, 'warn', { title: 'Sesi berakhir' });
                appendTerminalLog(`Sesi berakhir: ${why}`, 'warn');
            }
            if (p.expired) {
                const lbl = (PLAN_CONFIG[p.expiredPlan || prevPlan]?.name || 'berbayar');
                showToast(`Masa aktif Plan ${lbl} habis. Akun kembali ke Plan Free dan sisa limit hangus.`, 'warn', { title: 'Plan berakhir', duration: 6000 });
                appendTerminalLog(`Masa aktif Plan ${lbl} habis → Plan Free, limit 0.`, 'warn');
                window.loadMyBills?.();
            }
            return p;
        } catch (e) {
            // jaringan / maintenance: jangan logout, tandai offline saja
            userAccountState.syncState = 'offline';
            refreshPlanAndProfileUI();
            return null;
        } finally { inFlight = null; }
    })();
    return inFlight;
}

function startSessionPolling() {
    const schedule = () => {
        clearTimeout(pollTimer);
        const ms = document.visibilityState === 'visible' ? POLL_VISIBLE_MS : POLL_HIDDEN_MS;
        pollTimer = setTimeout(async () => { await refreshSessionNow(); schedule(); }, ms);
    };
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') refreshSessionNow().finally(schedule);
        else schedule();
    });
    window.addEventListener('online', () => refreshSessionNow());
    // Sinkron antar-tab: login/logout di tab lain langsung terlihat
    window.addEventListener('storage', e => { if (e.key === CACHE_KEY) refreshSessionNow(); });
    schedule();
}

// ---------------- Limit (dikurangi di server, atomik) ----------------
export async function consumeActivationLimit(amount = 1) {
    if (!userAccountState.isLoggedIn) return false;
    try {
        const r = await neonDb.consumeLimit(amount);
        applyServerUser(r.user);
        return true;
    } catch (e) {
        if (e.data?.user) applyServerUser(e.data.user);
        if (e.data?.loggedIn === false) refreshSessionNow();
        console.error('consumeLimit:', e);
        return false;
    }
}

export function ensureUserLoggedInForActivation() {
    if (!userAccountState.isLoggedIn) {
        showToast("Silakan Login / Daftar terlebih dahulu untuk mendapatkan Plan Free & melakukan aktivasi!");
        appendTerminalLog("Akses ditolak: Anda belum login. Silakan login dulu untuk mendapatkan Plan Free.", "warn");
        window.openAuthModal?.('login');
        return false;
    }
    if (PLAN_CONFIG[userAccountState.plan]?.months && userAccountState.planExpiresAt && serverNow() >= userAccountState.planExpiresAt) {
        refreshSessionNow();
        showToast("Masa aktif plan kamu sudah habis. Perpanjang plan untuk melanjutkan.", 'warn');
        window.setActiveTab('plan');
        return false;
    }
    if (userAccountState.remainingLimit <= 0 && userAccountState.plan === 'free' && starterClaimable()) {
        showToast("Plan Free belum aktif. Klaim Starter 3 hari dulu di Profil.", 'warn');
        appendTerminalLog("Plan Free belum aktif. Klaim Starter (3 hari, seminggu sekali) di menu Profil.", "warn");
        window.setActiveTab('profil');
        return false;
    }
    if (userAccountState.remainingLimit <= 0) {
        showToast("Sisa limit Anda sudah HABIS (0)! Klaim Starter lagi minggu depan di Profil, atau beli Plan Pro / Enterprise.");
        appendTerminalLog("Limit habis (0). Upgrade ke Plan Pro atau Enterprise diperlukan.", "error");
        window.setActiveTab('plan');
        return false;
    }
    return true;
}

// ---------------- Format waktu ----------------
export function fmtDate(ts, withTime = false) {
    if (!ts) return '-';
    const o = { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Makassar' };
    if (withTime) Object.assign(o, { hour: '2-digit', minute: '2-digit' });
    return new Date(ts).toLocaleString('id-ID', o) + (withTime ? ' WITA' : '');
}
export function fmtCountdown(ms) {
    if (ms <= 0) return 'Habis';
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const p = n => String(n).padStart(2, '0');
    return d > 0 ? `${d} hari ${p(h)}:${p(m)}:${p(sec)}` : `${p(h)}:${p(m)}:${p(sec)}`;
}
export function fmtDuration(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const p = n => String(n).padStart(2, '0');
    return h > 0 ? `${h}j ${p(m)}m ${p(sec)}s` : `${p(m)}m ${p(sec)}s`;
}

// ---------------- UI ----------------
const $ = id => document.getElementById(id);

export function refreshPlanAndProfileUI() {
    const activePlanKey = userAccountState.isLoggedIn ? (userAccountState.plan || 'free') : 'none';
    const planInfo = PLAN_CONFIG[activePlanKey] || PLAN_CONFIG.none;
    const rem = userAccountState.isLoggedIn ? userAccountState.remainingLimit : 0;
    const max = userAccountState.isLoggedIn ? (userAccountState.maxLimit || planInfo.maxLimit) : 0;

    const dashPlanBadge = $('dash-plan-badge');
    const dashLimitTitle = $('dash-limit-title');
    const dashLimitBox = $('dash-limit-box');
    const dashUserLabel = $('dash-user-label');
    if (dashPlanBadge) dashPlanBadge.textContent = userAccountState.isLoggedIn ? `PLAN ${planInfo.name}` : 'BELUM LOGIN';
    if (dashLimitTitle) dashLimitTitle.textContent = `SISA LIMIT: ${rem} / ${max}`;
    if (dashLimitBox) dashLimitBox.textContent = rem;
    if (dashUserLabel) dashUserLabel.textContent = userAccountState.isLoggedIn
        ? `${userAccountState.username.toUpperCase()} • ${userAccountState.syncState === 'offline' ? 'OFFLINE' : 'SESI LIVE'}`
        : `LOGIN LALU KLAIM STARTER DI PROFIL`;

    const sidePlanBadge = $('sidebar-plan-badge');
    if (sidePlanBadge) {
        sidePlanBadge.textContent = planInfo.name;
        sidePlanBadge.className = (!userAccountState.isLoggedIn || activePlanKey === 'free')
            ? "text-[9px] font-black bg-zinc-200 border border-black px-1.5 py-0.5 rounded uppercase"
            : "text-[9px] font-black bg-yellow-400 border border-black px-1.5 py-0.5 rounded uppercase";
    }

    if ($('plan-current-name')) $('plan-current-name').textContent = planInfo.name;
    if ($('plan-current-remaining')) $('plan-current-remaining').textContent = rem;
    if ($('plan-current-max')) $('plan-current-max').textContent = max;
    const extra = $('plan-limit-extra');
    if (extra) {
        const parts = [];
        const addonOn = userAccountState.isLoggedIn && userAccountState.addonLimit > 0 && Number(userAccountState.addonExpiresAt) > serverNow();
        if (userAccountState.isLoggedIn && userAccountState.dailyLimit) parts.push(`Limit utama ${userAccountState.baseLimit ?? rem}/${userAccountState.dailyLimit} · reset otomatis 00.00 WIB`);
        if (addonOn) parts.push(`Tambah Limit +${userAccountState.addonLimit} aktif sampai ${new Date(Number(userAccountState.addonExpiresAt)).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}`);
        extra.textContent = parts.join(' · ');
        extra.classList.toggle('hidden', !parts.length);
        const note = $('addon-active-note');
        if (note) { note.textContent = addonOn ? `Aktif: +${userAccountState.addonLimit} limit tersisa. Beli lagi untuk menambah 15 & memperpanjang 24 jam.` : ''; note.classList.toggle('hidden', !addonOn); }
    }
    window.__ayakaRenderCoid?.();
    if ($('plan-progress-bar')) {
        const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((rem / max) * 100))) : 0;
        $('plan-progress-bar').style.width = `${pct}%`;
    }

    const bulkAccessBadge = $('bulk-access-badge');
    const bulkLockedBox = $('bulk-locked-box');
    const bulkUnlockedBox = $('bulk-unlocked-box');
    const bulkLimitInfo = $('bulk-limit-info');
    if (userAccountState.isLoggedIn && planInfo.canBulk) {
        if (bulkAccessBadge) {
            bulkAccessBadge.textContent = `AKTIF (${planInfo.name})`;
            bulkAccessBadge.className = "text-[10px] font-black uppercase px-2 py-0.5 border border-black rounded bg-emerald-300";
        }
        bulkLockedBox?.classList.add('hidden');
        bulkUnlockedBox?.classList.remove('hidden');
        if (bulkLimitInfo) bulkLimitInfo.textContent = `Sisa Limit: ${rem} / ${max}`;
    } else {
        if (bulkAccessBadge) {
            bulkAccessBadge.textContent = userAccountState.isLoggedIn ? "TERKUNCI (FREE)" : "WAJIB LOGIN";
            bulkAccessBadge.className = "text-[10px] font-black uppercase px-2 py-0.5 border border-black rounded bg-red-300";
        }
        bulkLockedBox?.classList.remove('hidden');
        bulkUnlockedBox?.classList.add('hidden');
    }

    if ($('profile-display-name')) $('profile-display-name').textContent = userAccountState.isLoggedIn ? userAccountState.username : 'Guest User (Belum Login)';
    if ($('profile-display-email')) $('profile-display-email').textContent = userAccountState.isLoggedIn ? userAccountState.email : 'Login dulu untuk dapat Plan Free';
    window.__ayakaRenderAvatar?.(); // foto profil dirender oleh profile.js (cache + server)
    if ($('profile-plan-tag')) $('profile-plan-tag').textContent = userAccountState.isLoggedIn ? `PLAN ${planInfo.name}` : 'BELUM LOGIN';
    if ($('profile-limit-tag')) $('profile-limit-tag').textContent = `${rem} / ${max} Limit`;
    if ($('profile-session-id')) $('profile-session-id').textContent = userAccountState.isLoggedIn ? userAccountState.sessionId : '--';
    if ($('profile-login-time')) $('profile-login-time').textContent = userAccountState.isLoggedIn && userAccountState.loginTimestamp
        ? new Date(userAccountState.loginTimestamp).toLocaleTimeString('id-ID') : '--:--:--';
    if ($('profile-devices')) $('profile-devices').textContent = userAccountState.isLoggedIn
        ? `${userAccountState.devicesOnline} online / ${userAccountState.devicesTotal} sesi` : '--';
    if ($('profile-plan-expiry')) $('profile-plan-expiry').textContent = !userAccountState.isLoggedIn ? '--'
        : (planInfo.months && userAccountState.planExpiresAt ? fmtDate(userAccountState.planExpiresAt, true)
            : userAccountState.plan === 'free' ? (userAccountState.freeTrialEndsAt ? `${fmtDate(userAccountState.freeTrialEndsAt, true)} (Starter 3 hari)` : 'Starter belum diklaim') : '-');

    const profAuthStatus = $('profile-auth-status');
    if (profAuthStatus) {
        const st = !userAccountState.isLoggedIn ? 'guest' : userAccountState.syncState === 'offline' ? 'offline' : 'live';
        profAuthStatus.innerHTML = st === 'live' ? '<span class="live-dot"></span> LIVE' : st === 'offline' ? 'OFFLINE' : 'BELUM LOGIN';
        profAuthStatus.className = `text-[10px] font-black uppercase px-2 py-0.5 border border-black rounded inline-flex items-center gap-1 ${st === 'live' ? 'bg-emerald-300' : st === 'offline' ? 'bg-red-300' : 'bg-yellow-300'}`;
    }
    $('profile-login-form')?.classList.toggle('hidden', userAccountState.isLoggedIn);
    $('profile-session-tools')?.classList.toggle('hidden', !userAccountState.isLoggedIn);
    $('profile-session-card')?.classList.toggle('hidden', !userAccountState.isLoggedIn);
    const btnLogout = $('btn-logout-session');
    if (btnLogout) {
        btnLogout.classList.toggle('hidden', !userAccountState.isLoggedIn);
        btnLogout.classList.toggle('flex', userAccountState.isLoggedIn);
    }
    renderBillingSummary();
    renderStarterCard();
}

// ---------------- Klaim Starter (Plan Free 3 hari, seminggu sekali) ----------------
const isPaidNow = () => !!(PLAN_CONFIG[userAccountState.plan]?.months && Number(userAccountState.planExpiresAt) > serverNow());
function starterClaimable() {
    if (!userAccountState.isLoggedIn || isPaidNow()) return false;
    const next = Number(userAccountState.starterNextClaimAt || 0);
    return userAccountState.starterCanClaim || (!!next && serverNow() >= next);
}
function renderStarterCard() {
    const box = $('starter-claim-box');
    if (!box) return;
    box.classList.toggle('hidden', !userAccountState.isLoggedIn);
    if (!userAccountState.isLoggedIn) return;
    const now = serverNow();
    const btn = $('btn-claim-starter'), badge = $('starter-badge'), st = $('starter-status'), bar = $('starter-bar');
    const exp = Number(userAccountState.starterExpiresAt || 0);
    const claimedAt = Number(userAccountState.starterClaimedAt || 0);
    const next = Number(userAccountState.starterNextClaimAt || 0);
    const active = exp > now;
    const can = starterClaimable();
    let badgeText = 'Belum Diklaim', badgeCls = 'bg-yellow-300', status = '', pct = 0;
    if (isPaidNow()) {
        badgeText = 'Plan Berbayar'; badgeCls = 'bg-zinc-200';
        status = `Kamu sedang memakai Plan ${PLAN_CONFIG[userAccountState.plan].name}. Starter khusus Plan Free.`;
    } else if (active) {
        badgeText = 'Aktif'; badgeCls = 'bg-emerald-300';
        status = `Starter aktif, sisa ${fmtCountdown(exp - now)} (berakhir ${fmtDate(exp, true)}). Klaim berikutnya ${fmtDate(next, true)}.`;
        pct = Math.max(0, Math.min(100, ((exp - now) / (exp - claimedAt || 1)) * 100));
    } else if (can) {
        badgeText = claimedAt ? 'Bisa Diklaim' : 'Belum Diklaim'; badgeCls = 'bg-yellow-300';
        status = claimedAt ? 'Starter minggu ini sudah bisa diklaim lagi.' : 'Plan Free belum aktif. Klaim Starter untuk mulai memakai 10 limit & API key selama 3 hari.';
    } else if (next) {
        badgeText = 'Menunggu'; badgeCls = 'bg-red-300';
        status = `Starter sudah berakhir. Klaim lagi dalam ${fmtCountdown(next - now)} (${fmtDate(next, true)}).`;
        pct = Math.max(0, Math.min(100, 100 - ((next - now) / (7 * 86400000)) * 100));
    }
    if (badge) { badge.textContent = badgeText; badge.className = `text-[9px] font-black uppercase border border-black px-1.5 py-0.5 rounded ${badgeCls}`; }
    if (st) st.textContent = status;
    if (bar) { bar.style.width = `${pct}%`; bar.className = `h-full transition-all duration-500 ${active ? 'bg-emerald-400' : 'bg-yellow-400'}`; }
    if (btn && !btn.dataset.busy) {
        btn.disabled = !can;
        const html = can ? '<i class="fa-solid fa-gift"></i> Klaim Starter 3 Hari'
            : active ? '<i class="fa-solid fa-circle-check"></i> Starter Sedang Aktif'
            : '<i class="fa-solid fa-clock"></i> Klaim Lagi Minggu Depan';
        if (btn.dataset.html !== html) { btn.innerHTML = html; btn.dataset.html = html; }
    }
}
window.claimStarterPlan = async function() {
    const btn = $('btn-claim-starter');
    if (!userAccountState.isLoggedIn) { window.openAuthModal?.('login'); return; }
    if (!btn || btn.dataset.busy) return;
    btn.dataset.busy = '1'; btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Mengklaim...'; btn.dataset.html = '';
    try {
        const r = await neonDb.claimStarter();
        applyServerUser(r.user);
        showToast(`Starter aktif! 10 limit & API key Plan Free berlaku sampai ${fmtDate(r.periodEnd, true)}.`, 'success', { title: 'Klaim berhasil', duration: 5000 });
        appendTerminalLog(`Starter Plan Free diklaim. Aktif sampai ${fmtDate(r.periodEnd, true)}. Bill ${r.invoiceId}.`, 'success');
    } catch (e) {
        if (e.data?.user) applyServerUser(e.data.user);
        showToast(e.message || 'Gagal klaim Starter', 'error');
    } finally {
        delete btn.dataset.busy;
        renderStarterCard();
    }
};

// Kartu "Masa Aktif & Billing" di halaman Plan (diperbarui tiap detik oleh tickLive)
function renderBillingSummary() {
    const box = $('billing-summary');
    if (!box) return;
    const key = userAccountState.isLoggedIn ? userAccountState.plan : 'none';
    const cfg = PLAN_CONFIG[key] || PLAN_CONFIG.none;
    const paid = cfg.months > 0 && userAccountState.planExpiresAt;
    const trial = key === 'free' && userAccountState.freeTrialEndsAt;
    const start = paid ? userAccountState.planStartedAt : trial ? userAccountState.freeTrialStartedAt : null;
    const end = paid ? userAccountState.planExpiresAt : trial ? userAccountState.freeTrialEndsAt : null;
    $('billing-plan-duration').textContent = cfg.durationLabel;
    $('billing-start').textContent = start ? fmtDate(start) : '-';
    $('billing-end').textContent = end ? fmtDate(end, true) : (key === 'free' ? 'Sudah berakhir' : '-');
    $('billing-countdown-wrap').classList.toggle('hidden', !end);
    const trialOver = key === 'free' && (!trial || serverNow() >= userAccountState.freeTrialEndsAt);
    $('billing-free-note').classList.toggle('hidden', !!paid);
    $('billing-free-note').textContent = !userAccountState.isLoggedIn
        ? 'Login dulu untuk melihat masa aktif & bill.'
        : !trial
            ? 'Plan Free belum aktif. Klaim Starter 3 hari di menu Profil (bisa diklaim seminggu sekali).'
            : trialOver
            ? 'Starter Plan Free 3 hari sudah habis. Klaim lagi di Profil seminggu sekali, atau upgrade ke Pro (1 bulan) / Enterprise (1 tahun).'
            : 'Plan Free (Starter): 10 limit & akses API key + endpoint Free selama 3 hari. Endpoint PRO khusus Pro & Enterprise.';
    tickLive();
}

function tickLive() {
    // Durasi sesi (berdasarkan waktu login dari server)
    const durEl = $('profile-session-duration');
    if (durEl) durEl.textContent = userAccountState.isLoggedIn && userAccountState.loginTimestamp
        ? fmtDuration(serverNow() - userAccountState.loginTimestamp) : '00m 00s';
    const syncEl = $('profile-last-sync');
    if (syncEl) syncEl.textContent = userAccountState.isLoggedIn && userAccountState.lastSyncAt
        ? `${Math.max(0, Math.round((Date.now() - userAccountState.lastSyncAt) / 1000))} dtk lalu` : '--';

    // Hitung mundur masa aktif plan
    const cfg = PLAN_CONFIG[userAccountState.plan];
    const isTrial = userAccountState.plan === 'free' && userAccountState.freeTrialEndsAt;
    const endAt = cfg?.months ? userAccountState.planExpiresAt : isTrial ? userAccountState.freeTrialEndsAt : null;
    const startAt = cfg?.months ? userAccountState.planStartedAt : isTrial ? userAccountState.freeTrialStartedAt : null;
    if (userAccountState.isLoggedIn && endAt) {
        const left = endAt - serverNow();
        const total = endAt - (startAt || endAt);
        if ($('billing-countdown')) $('billing-countdown').textContent = fmtCountdown(left);
        if ($('billing-time-bar')) $('billing-time-bar').style.width = `${total > 0 ? Math.max(0, Math.min(100, (left / total) * 100)) : 0}%`;
        if ($('billing-days-left')) $('billing-days-left').textContent = `${Math.max(0, Math.ceil(left / 86400000))} hari lagi`;
        if (cfg?.months && left <= 0 && !tickLive.expiring) { tickLive.expiring = true; refreshSessionNow().finally(() => { tickLive.expiring = false; }); }
        if (isTrial && left <= 0 && !tickLive.trialDone) { tickLive.trialDone = true; renderBillingSummary(); refreshSessionNow(); listeners.forEach(fn => { try { fn(userAccountState); } catch (e) {} }); }
        if (isTrial && left > 0) tickLive.trialDone = false;
    }
    renderStarterCard();
}
setInterval(tickLive, 1000);

// ---------------- Login / Logout ----------------
// Pop-up Login / Daftar: email + sandi, verifikasi Cloudflare Turnstile, sesi real-time
const authUi = { mode: 'login', tsEnabled: null, siteKey: '', widget: null, token: '' };
function tsMsg(text, cls = '') { const el = $('auth-ts-status'); if (el) { el.textContent = text; el.className = 'auth-ts-status ' + cls; } }
function syncSubmit() {
    const btn = $('auth-submit'); if (!btn) return;
    const agreed = Boolean($('auth-agree')?.checked);
    btn.disabled = !agreed || (authUi.tsEnabled === true && !authUi.token);
    document.querySelectorAll('.auth-oauth-btn').forEach(a => { a.classList.toggle('is-off', !agreed); a.setAttribute('aria-disabled', String(!agreed)); });
}
// Kotak centang persetujuan Syarat & Ketentuan + Kebijakan Privasi wajib dicentang sebelum login / daftar
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'auth-agree') { e.target.closest('.auth-check')?.classList.remove('is-warn'); syncSubmit(); } });
document.addEventListener('click', (e) => {
    const a = e.target.closest('.auth-oauth-btn'); if (!a) return;
    if (!$('auth-agree')?.checked) { e.preventDefault(); $('auth-agree')?.closest('.auth-check')?.classList.add('is-warn'); showToast('Setujui Syarat & Ketentuan serta Kebijakan Privasi dulu', 'warn'); }
}, true);
function loadTs() {
    return new Promise((resolve, reject) => {
        if (window.turnstile) return resolve(window.turnstile);
        let sc = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
        if (!sc) { sc = document.createElement('script'); sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; sc.async = true; document.head.appendChild(sc); }
        const t0 = Date.now();
        (function wait() { if (window.turnstile) return resolve(window.turnstile); if (Date.now() - t0 > 15000) return reject(new Error('timeout')); setTimeout(wait, 150); })();
    });
}
async function setupAuthTurnstile() {
    authUi.token = ''; syncSubmit();
    try {
        if (authUi.tsEnabled === null) {
            const j = await (await fetch('/api/turnstile', { cache: 'no-store', credentials: 'same-origin' })).json();
            authUi.tsEnabled = Boolean(j.enabled && j.siteKey); authUi.siteKey = j.siteKey || '';
        }
    } catch (e) { authUi.tsEnabled = null; tsMsg('Gagal memuat verifikasi Cloudflare. Tutup lalu buka lagi.', 'bad'); return; }
    if (!authUi.tsEnabled) { $('auth-turnstile')?.classList.add('hidden'); tsMsg(''); syncSubmit(); return; }
    try {
        const ts = await loadTs();
        const slot = $('auth-turnstile');
        if (authUi.widget !== null) { try { ts.reset(authUi.widget); } catch (e) { authUi.widget = null; } }
        if (authUi.widget === null) {
            slot.innerHTML = '';
            authUi.widget = ts.render(slot, {
                sitekey: authUi.siteKey, action: 'user-login',
                // Layar HP sempit (< 340 px): widget compact agar tidak keluar dari pop-up
                size: (slot.clientWidth || window.innerWidth) < 300 ? 'compact' : 'normal',
                theme: document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
                callback: (tok) => { authUi.token = tok; tsMsg('Terverifikasi Cloudflare', 'ok'); syncSubmit(); },
                'expired-callback': () => { authUi.token = ''; tsMsg('Verifikasi kedaluwarsa, centang lagi.', 'bad'); syncSubmit(); },
                'error-callback': () => { authUi.token = ''; tsMsg('Verifikasi gagal, coba lagi.', 'bad'); syncSubmit(); }
            });
        }
        tsMsg('Centang verifikasi Cloudflare untuk melanjutkan.');
    } catch (e) { tsMsg('Gagal memuat Cloudflare Turnstile. Periksa koneksi / matikan adblock.', 'bad'); }
}
window.setAuthMode = function(mode) {
    authUi.mode = mode === 'register' ? 'register' : 'login';
    const reg = authUi.mode === 'register';
    document.querySelector('.auth-card')?.setAttribute('data-mode', authUi.mode);
    document.querySelector('.auth-tabs')?.setAttribute('data-mode', authUi.mode);
    document.querySelectorAll('[data-auth-tab]').forEach(b => b.classList.toggle('on', b.dataset.authTab === authUi.mode));
    if ($('auth-title')) $('auth-title').textContent = reg ? 'Buat akun Ayaka' : 'Masuk ke Ayaka';
    if ($('auth-sub')) $('auth-sub').textContent = reg ? 'Akun baru langsung dapat Plan Free. Sesi tersinkron real-time.' : 'Lanjutkan sesi kamu, tersinkron real-time di semua perangkat.';
    const sb = $('auth-submit')?.querySelector('span'); if (sb) sb.textContent = reg ? 'Daftar & Masuk' : 'Masuk';
    const pw = $('auth-password'); if (pw) pw.autocomplete = reg ? 'new-password' : 'current-password';
    if (pw && pw.type === 'text') window.toggleAuthPassword();
};
window.openAuthModal = function(mode = 'login') {
    if (userAccountState.isLoggedIn) { showToast(`Kamu sudah login sebagai ${userAccountState.username}.`, 'success'); return; }
    const m = $('auth-modal'); if (!m) return;
    window.setAuthMode(mode);
    m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('auth-open');
    syncSubmit();
    setupAuthTurnstile();
    setTimeout(() => (authUi.mode === 'register' ? $('auth-username') : $('auth-email'))?.focus({ preventScroll: true }), 380);
};
window.closeAuthModal = function() {
    const m = $('auth-modal'); if (!m) return;
    m.classList.remove('open'); m.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('auth-open');
};
window.toggleAuthPassword = function() {
    const pw = $('auth-password'), ic = $('auth-eye-icon'); if (!pw) return;
    const show = pw.type === 'password'; pw.type = show ? 'text' : 'password';
    if (ic) ic.className = show ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
    if ($('auth-eye-text')) $('auth-eye-text').textContent = show ? 'Tutup' : 'Lihat';
    $('auth-eye')?.setAttribute('aria-pressed', String(show));
    $('auth-eye')?.setAttribute('aria-label', show ? 'Sembunyikan sandi' : 'Lihat sandi');
};
document.addEventListener('click', (e) => { const t = e.target.closest('[data-auth-tab]'); if (t) window.setAuthMode(t.dataset.authTab); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('auth-modal')?.classList.contains('open')) window.closeAuthModal(); });

window.handleAuthSubmit = async function(e) {
    if (e) e.preventDefault();
    const reg = authUi.mode === 'register';
    const username = ($('auth-username')?.value || '').trim();
    const email = ($('auth-email')?.value || '').trim();
    const password = $('auth-password')?.value || '';
    if (reg && username.length < 2) return showToast('Nama pengguna minimal 2 karakter', 'warn');
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return showToast('Format email tidak valid', 'warn');
    if (password.length < 6) return showToast('Sandi minimal 6 karakter', 'warn');
    if (!$('auth-agree')?.checked) { $('auth-agree')?.closest('.auth-check')?.classList.add('is-warn'); return showToast('Setujui Syarat & Ketentuan serta Kebijakan Privasi dulu', 'warn'); }
    if (authUi.tsEnabled && !authUi.token) return showToast('Selesaikan verifikasi Cloudflare dulu', 'warn');
    const btn = $('auth-submit'); const old = btn?.innerHTML;
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Membuat sesi real-time...'; }
    try {
        const p = await neonDb.login({ mode: authUi.mode, username, email, password, turnstileToken: authUi.token });
        applyServerAccount(p);
        $('auth-form')?.reset();
        window.closeAuthModal();
        const lim = `${userAccountState.remainingLimit} limit`;
        appendTerminalLog(`Sesi login ${userAccountState.sessionId} aktif untuk ${userAccountState.username} (${userAccountState.email}). Plan: ${userAccountState.plan.toUpperCase()} | Sisa: ${lim}.`, "success");
        showToast(p.isNew ? `Akun baru dibuat. Plan FREE aktif (${lim}).` : `Login berhasil. Plan ${userAccountState.plan.toUpperCase()} aktif (${lim}).`, 'success', { title: 'Sesi live' });
        if (p.expired) showToast('Masa aktif plan berbayar kamu sudah habis, akun kembali ke Plan Free.', 'warn');
        window.loadMyOrders?.(); window.loadMyBills?.(); window.loadMySessions?.();
    } catch (err) {
        showToast(err.message, 'error', { title: reg ? 'Daftar gagal' : 'Login gagal' });
        if (/terdaftar\. Silakan pilih Masuk/.test(err.message)) window.setAuthMode('login');
        else if (/belum terdaftar|belum punya sandi/.test(err.message)) window.setAuthMode('register');
    } finally {
        if (btn) { btn.innerHTML = old; }
        // Token Turnstile hanya sekali pakai → minta centang ulang
        authUi.token = '';
        if (authUi.tsEnabled && authUi.widget !== null && window.turnstile) { try { window.turnstile.reset(authUi.widget); tsMsg('Centang verifikasi Cloudflare untuk melanjutkan.'); } catch (er) {} }
        syncSubmit();
    }
};
// Kompatibilitas pemanggilan lama
window.handleRealTimeLogin = function(e) { if (e) e.preventDefault(); window.openAuthModal('login'); };

window.handleRealTimeLogout = async function(all = false) {
    if (all) {
        const ok = await window.showConfirm('Semua perangkat yang login dengan akun ini akan langsung keluar.', { title: 'Keluar dari semua perangkat?', okText: 'Keluar semua', danger: true });
        if (!ok) return;
    }
    try { await neonDb.logout(all); } catch (err) { console.error('logout:', err); }
    resetToGuest();
    saveUserState();
    window.loadMyOrders?.(); window.loadMyBills?.(); window.loadMySessions?.();
    appendTerminalLog(all ? "Semua sesi akun dikeluarkan." : "Sesi logout. Login kembali untuk menggunakan aktivasi & Plan Free.", "warn");
    showToast(all ? "Semua sesi berhasil dikeluarkan." : "Sesi logout berhasil. Silakan login kembali untuk menggunakan aktivasi.");
};

// ---------------- Daftar perangkat / sesi aktif ----------------
function esc(v) { return String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function deviceName(ua) {
    ua = String(ua || '');
    const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Perangkat';
    const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    return `${br} · ${os}`;
}
window.loadMySessions = async function() {
    const list = $('my-sessions-list'); if (!list) return;
    if (!userAccountState.isLoggedIn) { list.innerHTML = ''; return; }
    try {
        const r = await neonDb.mySessions();
        list.innerHTML = r.rows.map(s => `<div class="order-row">
            <div class="min-w-0">
                <b class="text-[11px] block truncate">${esc(deviceName(s.userAgent))}${s.current ? ' <span class="order-chip st-paid">Perangkat ini</span>' : ''}</b>
                <span class="text-[10px] font-semibold text-gray-500 block truncate">${esc(s.sessionId)} · login ${esc(fmtDate(s.loginAt, true))}</span>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
                <span class="order-chip ${s.online ? 'st-paid' : ''}">${s.online ? 'Online' : 'Idle'}</span>
                ${s.current ? '' : `<button type="button" class="btn-mini no" onclick="revokeMySession('${esc(s.sessionId)}')"><i class="fa-solid fa-xmark"></i> Keluarkan</button>`}
            </div></div>`).join('') || '<p class="text-[11px] font-semibold text-gray-500">Tidak ada sesi aktif.</p>';
    } catch (e) {
        list.innerHTML = `<p class="text-[11px] font-semibold text-gray-500">Gagal memuat sesi: ${esc(e.message)}</p>`;
    }
};
window.revokeMySession = async function(sessionId) {
    try {
        await neonDb.revokeSession(sessionId);
        showToast('Perangkat dikeluarkan. Sesinya berakhir dalam beberapa detik.', 'success');
        window.loadMySessions();
        refreshSessionNow();
    } catch (e) { showToast('Gagal: ' + e.message, 'error'); }
};
// Perbarui daftar perangkat tiap 10 dtk saat tab Profil terbuka
setInterval(() => {
    const v = $('view-profil');
    if (userAccountState.isLoggedIn && v && !v.classList.contains('hidden') && document.visibilityState === 'visible') window.loadMySessions();
}, 10000);

// ---------------- Tombol Login / Daftar di Beranda (status sesi real-time) ----------------
function renderLandingLogin(st = userAccountState) {
    const btn = $('ld-auth-btn'), live = $('ld-auth-live');
    if (!btn || !live) return;
    btn.classList.toggle('hidden', !!st.isLoggedIn);
    live.classList.toggle('hidden', !st.isLoggedIn);
    if (st.isLoggedIn) {
        if ($('ld-auth-user')) $('ld-auth-user').textContent = st.username || st.email;
        if ($('ld-auth-plan')) $('ld-auth-plan').textContent = `${String(st.plan || 'free').toUpperCase()} · ${st.remainingLimit ?? 0}`;
    }
}
onAccountChange(renderLandingLogin);
document.addEventListener('DOMContentLoaded', () => renderLandingLogin());
renderLandingLogin();

// ---------------- Login dengan Google / GitHub (OAuth) ----------------
let oauthOn = { google: true, github: true };
fetch('/api/config').then(r => r.json()).then(c => { if (c && c.oauth) oauthOn = c.oauth; markOauth(); }).catch(() => {});
function markOauth() {
    document.querySelectorAll('[data-oauth]').forEach(a => a.classList.toggle('is-off', !oauthOn[a.dataset.oauth]));
}
document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-oauth]');
    if (!a) return;
    const prov = a.dataset.oauth;
    if (!oauthOn[prov]) {
        e.preventDefault();
        showToast(`Login dengan ${prov === 'google' ? 'Google' : 'GitHub'} belum diaktifkan admin. Pakai nama & email dulu.`, 'warn');
        return;
    }
    a.classList.add('is-off');
    a.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> Menghubungkan ${prov === 'google' ? 'Google' : 'GitHub'}...`;
});
// Hasil kembali dari /api/auth/{provider}/callback
(function handleOauthReturn() {
    const q = new URLSearchParams(location.search);
    const ok = q.get('login'), err = q.get('login_error'), isNew = q.get('new') === '1';
    if (!ok && !err) return;
    ['login', 'login_error', 'new'].forEach(k => q.delete(k));
    history.replaceState(null, '', location.pathname + (q.toString() ? `?${q}` : '') + location.hash);
    if (err) { setTimeout(() => showToast(err, 'error', { title: 'Login gagal' }), 400); return; }
    const label = ok === 'github' ? 'GitHub' : 'Google';
    refreshSessionNow().then(() => {
        const lim = `${userAccountState.remainingLimit} limit`;
        appendTerminalLog(`Login dengan ${label} berhasil: ${userAccountState.username} (${userAccountState.email}).`, 'success');
        showToast(isNew ? `Akun baru dibuat via ${label}. Plan FREE aktif (${lim}).` : `Login dengan ${label} berhasil. Plan ${String(userAccountState.plan).toUpperCase()} aktif (${lim}).`, 'success', { title: 'Sesi live' });
        window.loadMyOrders?.(); window.loadMyBills?.(); window.loadMySessions?.();
    });
})();
