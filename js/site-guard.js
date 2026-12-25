// =====================================================================
// SITE GUARD
// 1. Verifikasi Cloudflare Turnstile sebelum masuk halaman
// 2. Maintenance real-time (status dari Neon, dicek berkala)
// 3. Total pengunjung (+1 setiap website dibuka)
// =====================================================================
import { neonDb } from './neon-client.js';
import { showToast } from './utils.js';

const $ = (id) => document.getElementById(id);
const POLL_MS = 5000;
let siteState = { maintenance: false, maintenanceMessage: '', maintenanceUpdatedAt: 0, totalVisits: 0 };
let pollTimer = null;

function adminCred() {
    try { return JSON.parse(sessionStorage.getItem('ayaka-admin-cred') || 'null'); } catch (e) { return null; }
}

// ---------------- 1. CLOUDFLARE TURNSTILE ----------------
function loadTurnstileScript() {
    return new Promise((resolve, reject) => {
        if (window.turnstile) return resolve(window.turnstile);
        const s = document.createElement('script');
        s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        s.async = true; s.defer = true;
        s.onload = () => resolve(window.turnstile);
        s.onerror = () => reject(new Error('Gagal memuat Cloudflare Turnstile'));
        document.head.appendChild(s);
    });
}

function closeGate() {
    const gate = $('cf-gate');
    if (!gate) return;
    const wasVisible = !gate.classList.contains('cf-gate-out') && getComputedStyle(gate).visibility !== 'hidden';
    gate.classList.add('cf-gate-out');
    document.documentElement.classList.remove('gate-open');
    // Putar ulang animasi judul hero setelah gerbang verifikasi tertutup
    const ld = $('landing');
    if (wasVisible && ld && !ld.classList.contains('ld-hidden') && window.__playHeroTitle) window.__playHeroTitle();
    setTimeout(() => gate.remove(), 450);
}

// Jeda verifikasi: setelah lolos, gerbang tidak muncul lagi selama GATE_COOLDOWN_MS
// (refresh / buka ulang website dalam jeda ini langsung masuk tanpa verifikasi)
const GATE_COOLDOWN_MS = 5 * 60 * 1000; // 5 menit
const GATE_KEY = 'ayk_gate_at';
function gateCooldownActive() {
    try { const t = Number(localStorage.getItem(GATE_KEY) || 0); return t > 0 && Date.now() - t < GATE_COOLDOWN_MS; } catch (e) { return false; }
}
function markGatePassed() { try { localStorage.setItem(GATE_KEY, String(Date.now())); } catch (e) {} }
function clearGatePassed() { try { localStorage.removeItem(GATE_KEY); } catch (e) {} }

// Gerbang ditampilkan saat website dibuka, lalu dijeda GATE_COOLDOWN_MS setelah lolos
function openGate() {
    const gate = $('cf-gate');
    if (!gate) return;
    gate.classList.remove('cf-gate-out');
    document.documentElement.classList.add('gate-open');
}

function fetchWithTimeout(url, opts = {}, ms = 6000) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    return fetch(url, { ...opts, signal: ctl.signal }).finally(() => clearTimeout(t));
}

function gateStatus(text, state, retry) {
    const el = $('cf-gate-status');
    if (!el) return;
    el.dataset.state = state || '';
    const icon = state === 'wait' ? '<i class="fa-solid fa-spinner animate-spin"></i> ' : state === 'ok' ? '<i class="fa-solid fa-circle-check"></i> ' : state === 'error' ? '<i class="fa-solid fa-triangle-exclamation"></i> ' : '';
    el.innerHTML = icon + '<span></span>';
    el.querySelector('span').textContent = text;
    const btn = $('cf-gate-retry');
    if (btn) btn.classList.toggle('hidden', !retry);
}

// Arti kode error Turnstile (https://developers.cloudflare.com/turnstile/troubleshooting/client-side-errors/error-codes/)
function explainTurnstileError(code) {
    const c = String(code || '');
    if (c.startsWith('1102')) return 'Domain ini belum didaftarkan di widget Turnstile (hostname). Hubungi admin.';
    if (c.startsWith('1101') || c === '400020') return 'Site key Turnstile tidak valid. Hubungi admin.';
    if (c.startsWith('1105')) return 'Browser ini tidak didukung. Perbarui browser atau buka lewat Chrome.';
    if (c.startsWith('1106') || c.startsWith('1108') || c.startsWith('1109')) return 'Waktu verifikasi habis. Coba lagi.';
    if (c.startsWith('2005')) return 'Widget Cloudflare diblokir (adblock / Private DNS / VPN). Matikan sementara lalu coba lagi.';
    if (c.startsWith('3000') || c.startsWith('6000')) return 'Cloudflare belum yakin kamu manusia. Tekan Coba Lagi; bila tetap gagal, buka lewat Chrome tanpa mode hemat data / VPN.';
    return 'Verifikasi terganggu. Tekan Coba Lagi.';
}

export async function humanGate(config) {
    let siteKey = config?.turnstileSiteKey;
    try {
        const r = await fetchWithTimeout('/api/turnstile', { cache: 'no-store', credentials: 'same-origin' });
        const j = await r.json();
        if (j.misconfigured) console.warn('[turnstile] konfigurasi server salah, verifikasi dilewati:', j.codes);
        if (!j.enabled) { closeGate(); return true; }
        // Masih dalam jeda & cookie server masih sah → lewati verifikasi
        if (j.verified && gateCooldownActive()) { closeGate(); return true; }
        if (!j.verified) clearGatePassed();
        siteKey = j.siteKey || siteKey;
    } catch (e) {
        if (!siteKey) { closeGate(); return true; }
    }
    if (!siteKey) { closeGate(); return true; }

    openGate();
    gateStatus('Memuat verifikasi Cloudflare…', 'wait');
    let ts;
    try { ts = await loadTurnstileScript(); }
    catch (e) {
        gateStatus('Gagal memuat verifikasi Cloudflare. Periksa koneksi / matikan adblock lalu tekan Coba Lagi.', 'error', true);
        const btn = $('cf-gate-retry'); if (btn) btn.onclick = () => location.reload();
        return new Promise(() => {});
    }

    return new Promise((resolve) => {
        let widgetId = null, autoRetries = 0;
        const MAX_AUTO = 3;
        const reset = () => { try { ts.reset(widgetId); } catch (e) { try { ts.remove(widgetId); } catch (er) {} widgetId = render(); } };
        const btn = $('cf-gate-retry');
        if (btn) btn.onclick = () => { autoRetries = 0; gateStatus('Mengulang verifikasi…', 'wait'); reset(); };

        const render = () => ts.render('#cf-turnstile', {
            sitekey: siteKey,
            theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
            language: 'auto',
            retry: 'auto',
            'retry-interval': 3000,
            'refresh-expired': 'auto',
            'refresh-timeout': 'auto',
            callback: async (token) => {
                gateStatus('Memeriksa token ke server…', 'wait');
                try {
                    const r = await fetch('/api/turnstile', {
                        method: 'POST', credentials: 'same-origin',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ token })
                    });
                    const j = await r.json().catch(() => ({}));
                    if (j.verified) {
                        markGatePassed();
                        gateStatus('Verifikasi berhasil. Selamat datang.', 'ok');
                        setTimeout(closeGate, 500);
                        resolve(true);
                    } else {
                        const codes = (j.codes || []).join(', ');
                        gateStatus('Server menolak token' + (codes ? ' (' + codes + ')' : '') + '. Tekan Coba Lagi.', 'error', true);
                    }
                } catch (e) {
                    gateStatus('Server tidak merespons. Tekan Coba Lagi.', 'error', true);
                }
            },
            'expired-callback': () => { gateStatus('Token kedaluwarsa, memperbarui…', 'wait'); },
            'timeout-callback': () => { gateStatus('Waktu habis, memperbarui…', 'wait'); },
            'error-callback': (code) => {
                console.warn('[turnstile] error', code);
                const fatal = /^(1101|1102|1105)/.test(String(code)) || String(code) === '400020';
                if (!fatal && autoRetries < MAX_AUTO) {
                    autoRetries++;
                    gateStatus(`Mengulang verifikasi otomatis (${autoRetries}/${MAX_AUTO})…`, 'wait');
                    setTimeout(reset, 1200 * autoRetries);
                } else {
                    gateStatus(explainTurnstileError(code) + ` [kode ${code}]`, 'error', true);
                }
                return true; // error sudah ditangani
            }
        });
        widgetId = render();
        gateStatus('Selesaikan verifikasi Cloudflare di atas.', 'wait');
        // Widget tidak tampil dalam 12 detik → kemungkinan diblokir adblock / DNS / VPN
        setTimeout(() => {
            const slot = $('cf-turnstile');
            const shown = slot && slot.querySelector('iframe') && slot.getBoundingClientRect().height > 20;
            if (!shown && $('cf-gate')) gateStatus('Widget Cloudflare tidak muncul. Matikan adblock / Private DNS / VPN, lalu tekan Coba Lagi.', 'error', true);
        }, 12000);
    });
}

// ---------------- 2. MAINTENANCE ----------------
function renderMaintenanceOverlay() {
    const overlay = $('maintenance-overlay');
    const isAdmin = !!adminCred();
    const on = siteState.maintenance;
    if (overlay) {
        const show = on && !isAdmin;
        overlay.classList.toggle('hidden', !show);
        document.documentElement.classList.toggle('maintenance-lock', show);
        const msg = $('maintenance-msg');
        if (msg) msg.textContent = siteState.maintenanceMessage || 'Kami sedang melakukan perawatan server. Website akan kembali normal secepatnya.';
        const since = $('maintenance-since');
        if (since) since.textContent = siteState.maintenanceUpdatedAt ? new Date(siteState.maintenanceUpdatedAt).toLocaleString('id-ID') : '-';
    }
    const banner = $('maintenance-admin-banner');
    if (banner) banner.classList.toggle('hidden', !(on && isAdmin));
    renderAdminMaintenance();
}

function renderAdminMaintenance() {
    const box = $('admin-maint-card');
    if (!box) return;
    const on = siteState.maintenance;
    box.dataset.on = on ? '1' : '0';
    const label = $('admin-maint-label');
    if (label) label.textContent = on ? 'MAINTENANCE AKTIF' : 'WEBSITE NORMAL';
    const btn = $('admin-maint-toggle');
    if (btn && !btn.disabled) {
        btn.setAttribute('aria-checked', on ? 'true' : 'false');
        btn.innerHTML = on
            ? '<i class="fa-solid fa-power-off"></i> Matikan Maintenance'
            : '<i class="fa-solid fa-screwdriver-wrench"></i> Aktifkan Maintenance';
    }
    const upd = $('admin-maint-updated');
    if (upd) upd.textContent = siteState.maintenanceUpdatedAt ? new Date(siteState.maintenanceUpdatedAt).toLocaleString('id-ID') : 'belum pernah diubah';
    const msgInput = $('admin-maint-message');
    if (msgInput && document.activeElement !== msgInput && !msgInput.dataset.dirty) msgInput.value = siteState.maintenanceMessage || '';
}

function renderVisits() {
    const n = Number(siteState.totalVisits || 0).toLocaleString('id-ID');
    ['visitors-count', 'ld-stat-online', 'admin-total-visits'].forEach(id => { const el = $(id); if (el) el.textContent = n; });
}

async function refreshSiteStatus() {
    try {
        const s = await neonDb.getSiteStatus();
        const wasOn = siteState.maintenance;
        siteState = { ...siteState, ...s };
        renderMaintenanceOverlay();
        renderVisits();
        if (wasOn && !s.maintenance && !adminCred()) showToast('Maintenance selesai. Website kembali normal.', 'success');
    } catch (e) { /* jaringan putus: biarkan status terakhir */ }
}

export function startSiteStatusPolling() {
    refreshSiteStatus();
    clearInterval(pollTimer);
    pollTimer = setInterval(() => { if (document.visibilityState === 'visible') refreshSiteStatus(); }, POLL_MS);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshSiteStatus(); });
}

window.toggleMaintenance = async function () {
    const cred = adminCred();
    if (!cred) return showToast('Login admin dulu.', 'warn');
    const target = !siteState.maintenance;
    const msgInput = $('admin-maint-message');
    const message = msgInput ? msgInput.value.trim() : '';
    if (target) {
        const ok = await window.showConfirm('Semua pengunjung akan langsung melihat halaman maintenance dan semua API (aktivasi, pembayaran, REST API) ditolak sampai dimatikan lagi.', { title: 'Aktifkan maintenance?', okText: 'Aktifkan', danger: true });
        if (!ok) return;
    }
    const btn = $('admin-maint-toggle');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Menyimpan ke server…'; }
    try {
        const r = await neonDb.adminSetMaintenance(cred, target, message);
        siteState = { ...siteState, maintenance: r.maintenance, maintenanceMessage: r.maintenanceMessage, maintenanceUpdatedAt: r.maintenanceUpdatedAt };
        if (msgInput) delete msgInput.dataset.dirty;
        showToast(r.maintenance ? 'Maintenance aktif untuk semua pengunjung.' : 'Maintenance dimatikan. Website kembali normal.', 'success');
    } catch (e) {
        showToast('Gagal mengubah maintenance: ' + e.message, 'error');
    } finally {
        if (btn) btn.disabled = false;
        renderMaintenanceOverlay();
    }
};

document.addEventListener('input', (e) => { if (e.target && e.target.id === 'admin-maint-message') e.target.dataset.dirty = '1'; });
window.addEventListener('ayaka-admin-change', renderMaintenanceOverlay);

// ---------------- 3. TOTAL PENGUNJUNG ----------------
export async function registerVisitOnce() {
    // Server yang menentukan unik/tidak (cookie + ID perangkat). Refresh tidak menambah angka;
    // hanya perangkat baru yang menambah +1.
    try {
        const r = await neonDb.registerVisit(window.__userId);
        if (r.visitorId && r.visitorId !== window.__userId) {
            window.__userId = r.visitorId;
            try { localStorage.setItem('ayaka-visitor-id', r.visitorId); } catch (e) {}
        }
        siteState.totalVisits = r.totalVisits;
        renderVisits();
    } catch (e) { /* maintenance / jaringan: coba lagi di kunjungan berikutnya */ }
}
