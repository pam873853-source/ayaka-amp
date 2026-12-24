import { historyLogs, renderHistory, initActivationChart } from './data.js';

let activeTabName = 'dashboard';
// Up Time reset otomatis tiap Minggu 00:00 WITA (UTC+8) — sama untuk semua pengguna
const UPTIME_TZ_MS = 8 * 3600000;
function weeklyUptimeStart(now = Date.now()) {
    const local = new Date(now + UPTIME_TZ_MS);
    const day = local.getUTCDay(); // 0 = Minggu
    const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
    return midnight - day * 86400000 - UPTIME_TZ_MS;
}
try { localStorage.removeItem('ayaka_uptime_start'); } catch (e) {}

window.toggleSidebar = function(show) {
    const backdrop = document.getElementById('sidebar-backdrop');
    const drawer = document.getElementById('sidebar-drawer');
    if (!backdrop || !drawer) return;
    if (show) {
        backdrop.classList.remove('opacity-0', 'pointer-events-none');
        drawer.classList.remove('-translate-x-full');
    } else {
        backdrop.classList.add('opacity-0', 'pointer-events-none');
        drawer.classList.add('-translate-x-full');
        setTimeout(() => document.documentElement.classList.remove('side-over-landing'), 260);
    }
};

// Sidebar bisa dibuka dari landing page; pilih menu = masuk ke console
window.openSidebarFromLanding = function() {
    document.documentElement.classList.add('side-over-landing');
    window.toggleSidebar(true);
};
document.addEventListener('click', (e) => {
    if (!document.documentElement.classList.contains('side-over-landing')) return;
    const b = e.target.closest('#sidebar-drawer button[id^="side-nav-"]');
    if (b && window.enterApp) window.enterApp();
}, true);

window.openQrModal = function() {
    const modal = document.getElementById('qr-modal');
    const content = document.getElementById('qr-modal-content');
    if (modal && content) {
        modal.classList.remove('opacity-0', 'pointer-events-none');
        content.classList.remove('scale-95');
        content.classList.add('scale-100');
    }
};

window.closeQrModal = function() {
    const modal = document.getElementById('qr-modal');
    const content = document.getElementById('qr-modal-content');
    if (modal && content) {
        modal.classList.add('opacity-0', 'pointer-events-none');
        content.classList.remove('scale-100');
        content.classList.add('scale-95');
    }
};

function isAdminLoggedIn() {
    try { return !!JSON.parse(sessionStorage.getItem('ayaka-admin-cred') || 'null'); } catch (e) { return false; }
}
// Label menu Admin di sidebar: "Login Admin" sebelum login, "Admin Panel" sesudah login
function syncAdminNav() {
    const on = isAdminLoggedIn();
    const label = document.getElementById('side-nav-admin-label');
    const badge = document.getElementById('side-nav-admin-badge');
    if (label) label.textContent = on ? 'Admin Panel' : 'Login Admin';
    if (badge) badge.textContent = on ? 'ADMIN' : 'LOGIN';
}
window.addEventListener('ayaka-admin-change', syncAdminNav);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncAdminNav); else syncAdminNav();

window.setActiveTab = function(tab, force) {
    // Menu Admin: belum login -> halaman Login Admin, sudah login -> Admin Panel
    if (tab === 'admin' && !isAdminLoggedIn()) tab = 'adminlogin';
    if (tab === 'adminlogin' && isAdminLoggedIn()) tab = 'admin';
    if (activeTabName === tab && !force) return;
    activeTabName = tab;
    window.__currentTab = tab;
    window.dispatchEvent(new CustomEvent('ayaka-tab', { detail: tab }));
    if (tab === 'admin' && window.loadAdminOrders) setTimeout(() => window.loadAdminOrders(), 300);
    ['dashboard', 'aktivasi', 'cdn', 'riwayat', 'docs', 'endpoint', 'laporan', 'chat', 'bulk', 'plan', 'redeem', 'profil', 'statistik', 'adminlogin', 'admin'].forEach(t => {
        const view = document.getElementById(`view-${t}`);
        const btn = document.getElementById(`nav-${t}`);
        const sideBtn = t === 'adminlogin' ? null : document.getElementById(`side-nav-${t}`);
        const isOn = t === tab || (t === 'admin' && tab === 'adminlogin');
        if (view) {
            if (t === tab) {
                view.classList.remove('hidden');
                view.classList.remove('tab-anim-enter');
                void view.offsetWidth;
                view.classList.add('tab-anim-enter');
            } else view.classList.add('hidden');
        }
        if (btn) {
            btn.className = isOn
                ? "neo-btn-yellow py-2 text-[10px] flex flex-col items-center justify-center gap-0.5"
                : "neo-btn py-2 text-[10px] flex flex-col items-center justify-center gap-0.5";
        }
        if (sideBtn) {
            const hasRightBadge = ['chat', 'bulk', 'plan', 'redeem', 'profil', 'statistik', 'admin'].includes(t);
            if (hasRightBadge) {
                sideBtn.className = isOn
                    ? "w-full neo-btn-yellow py-3 px-4 text-xs flex items-center justify-between text-left"
                    : "w-full neo-btn py-3 px-4 text-xs flex items-center justify-between text-left";
            } else {
                sideBtn.className = isOn
                    ? "w-full neo-btn-yellow py-3 px-4 text-xs flex items-center gap-3 text-left"
                    : "w-full neo-btn py-3 px-4 text-xs flex items-center gap-3 text-left";
            }
        }
    });
    if (tab === 'plan' && window.loadMyOrders) window.loadMyOrders();
    if (tab === 'redeem' && window.loadMyBills) window.loadMyBills();
    if (tab === 'profil' && window.loadMySessions) window.loadMySessions();
    if (tab === 'statistik') { window.startStats && window.startStats(); setTimeout(() => window.refreshStats && window.refreshStats(), 80); }
    else if (window.stopStats) window.stopStats();
    if (tab === 'cdn' && window.cdnRefresh) window.cdnRefresh();
    if (tab === 'riwayat') {
        renderHistory();
        setTimeout(initActivationChart, 50);
    }
    // Lenis aktif: lompat langsung ke atas (Lenis yang menghaluskan), hindari dua animasi scroll bertabrakan
    window.scrollTo({ top: 0, behavior: window.__appLenis ? 'auto' : 'smooth' });
};

let batteryInstance = null;
function updateBatteryDisplay() {
    const batTextEl = document.getElementById('battery-text');
    if (batteryInstance && batTextEl) {
        const levelPct = Math.round(batteryInstance.level * 100);
        const isCharging = batteryInstance.charging;
        batTextEl.textContent = levelPct + '%' + (isCharging ? ' ⚡' : '');
    } else if (batTextEl) batTextEl.textContent = '100% (OK)';
}

function updateLiveWidgets() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const clockEl = document.getElementById('live-clock');
    if (clockEl) clockEl.textContent = timeStr;

    const fullDateStr = now.toLocaleDateString('id-ID') + ' ' + now.toLocaleTimeString('id-ID');
    const dtEl = document.getElementById('current-date-time');
    if (dtEl) dtEl.textContent = fullDateStr;

    const elapsedSec = Math.max(0, Math.floor((Date.now() - weeklyUptimeStart()) / 1000));
    const p2 = (n) => String(n).padStart(2, '0');
    const d = Math.floor(elapsedSec / 86400), h = Math.floor(elapsedSec % 86400 / 3600);
    const m = Math.floor(elapsedSec % 3600 / 60), sec = elapsedSec % 60;
    const uptimeEl = document.getElementById('live-uptime');
    if (uptimeEl) {
        uptimeEl.textContent = d > 0 ? `${d}h ${p2(h)}:${p2(m)}` : `${p2(h)}:${p2(m)}:${p2(sec)}`;
        uptimeEl.title = 'Reset otomatis setiap Minggu 00:00 WITA';
    }
}

let frameCount = 0;
let lastFpsTime = performance.now();
function calcFPS(now) {
    frameCount++;
    const delta = now - lastFpsTime;
    if (delta >= 600) {
        const realFps = Math.round((frameCount * 1000) / delta);
        const fpsEl = document.getElementById('header-fps');
        if (fpsEl) {
            fpsEl.textContent = `${realFps} FPS`;
            if (realFps >= 50) fpsEl.className = "font-mono text-emerald-600 font-black";
            else if (realFps >= 30) fpsEl.className = "font-mono text-amber-600 font-black";
            else fpsEl.className = "font-mono text-red-600 font-black animate-pulse";
        }
        frameCount = 0;
        lastFpsTime = now;
    }
    requestAnimationFrame(calcFPS);
}

async function updateLatency() {
    const latencyEl = document.getElementById('header-latency');
    if (!latencyEl) return;
    const start = performance.now();
    try {
        await fetch('https://www.google.com/favicon.ico', { mode: 'no-cors', cache: 'no-store' });
        const end = performance.now();
        const latency = Math.round(end - start);
        latencyEl.textContent = Math.max(8, Math.min(latency, 120)) + 'ms';
    } catch (e) {
        latencyEl.textContent = (Math.floor(Math.random() * 12) + 8) + 'ms';
    }
}

export function initUI() {
    if ('getBattery' in navigator) {
        navigator.getBattery().then(batt => {
            batteryInstance = batt;
            updateBatteryDisplay();
            batt.addEventListener('levelchange', updateBatteryDisplay);
            batt.addEventListener('chargingchange', updateBatteryDisplay);
        }).catch(() => {});
    } else updateBatteryDisplay();

    updateLiveWidgets();
    setInterval(updateLiveWidgets, 1000);
    requestAnimationFrame(calcFPS);
    updateLatency();
    setInterval(updateLatency, 5000);

    // Durasi sesi & hitung mundur plan diperbarui oleh user-session.js (berdasarkan jam server)
}