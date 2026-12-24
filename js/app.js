import { loadConfig } from './config.js';
import { loadUserState, userAccountState } from './user-session.js';
import { syncNeonActivations, syncNeonReports } from './data.js';
import { humanGate, startSiteStatusPolling, registerVisitOnce } from './site-guard.js';
import { initUI } from './ui.js';
import { neonDb } from './neon-client.js';

import './utils.js';
import './plan.js?v=2';
import './profile.js';
import './amp-api.js';
import './bulk.js';
import './ai-chat.js';
import './stats.js?v=2';

(async function bootstrap() {
    let config;
    try { config = await loadConfig(); }
    catch (e) { console.error('loadConfig failed:', e); config = { appId: 'ayaka-motion-default' }; }
    window.__config = config;

    // ----- Verifikasi Cloudflare Turnstile (wajib sebelum masuk halaman) -----
    await humanGate(config);

    // ID pengunjung tetap per browser (tidak berubah saat refresh)
    try {
        let vid = localStorage.getItem('ayaka-visitor-id');
        if (!vid) { vid = crypto.randomUUID(); localStorage.setItem('ayaka-visitor-id', vid); }
        window.__userId = vid;
    } catch (e) { if (!window.__userId) window.__userId = crypto.randomUUID(); }

    // ----- Maintenance real-time + total pengunjung -----
    startSiteStatusPolling();
    // Tunggu ID pengunjung resmi dari server supaya presence & Total Pengunjung memakai ID yang sama
    const visitReady = registerVisitOnce().catch(() => {});

    // ----- UPTIME: catat saat app load -----
    const t0 = performance.now();
    try { await neonDb.recordUptime(Math.round(performance.now() - t0)); }
    catch (e) { console.error('recordUptime:', e); }

    // ----- Presence (untuk daftar Pengunjung Real-Time di Admin Panel) -----
    // Ping tiap 15 detik saat tab terlihat + setiap pindah menu (halaman yang sedang dibuka ikut dikirim)
    const currentPage = () => document.documentElement.classList.contains('landing-open') ? 'landing' : (window.__currentTab || 'dashboard');
    let lastPing = 0, pingBusy = false;
    const pingPresence = async () => {
        if (pingBusy) return;
        pingBusy = true; lastPing = Date.now();
        try { await neonDb.updatePresence(window.__userId, currentPage()); } catch (e) { /* silent */ }
        finally { pingBusy = false; }
    };
    await Promise.race([visitReady, new Promise(r => setTimeout(r, 4000))]);
    await pingPresence();
    setInterval(() => { if (document.visibilityState === 'visible') pingPresence(); }, 15000);
    let tabPing = 0;
    window.addEventListener('ayaka-tab', () => { clearTimeout(tabPing); tabPing = setTimeout(() => { if (Date.now() - lastPing > 1500) pingPresence(); }, 800); });
    let wasLanding = currentPage() === 'landing';
    new MutationObserver(() => {
        const isLanding = currentPage() === 'landing';
        if (isLanding === wasLanding) return;
        wasLanding = isLanding;
        clearTimeout(tabPing); tabPing = setTimeout(pingPresence, 800);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    // Saat tab ditutup / refresh → keluarkan dari hitungan online
    const leave = () => {
        try {
            fetch('/api/db', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'leavePresence', data: { visitorId: window.__userId } }) });
        } catch (e) {}
    };
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pingPresence(); });

    // ----- User state -----
    loadUserState();

    // ----- Sinkron data awal -----
    try { await syncNeonActivations(); } catch (e) {}
    try { await syncNeonReports(); } catch (e) {}

    // ----- Uptime widget (24h) -----
    async function refreshUptimeBadge() {
        try {
            const stats = await neonDb.getUptimeStats();
            const el = document.getElementById('server-uptime-pct');
            if (el) el.textContent = `${stats.uptimePercentage}%`;
        } catch (e) {}
    }
    refreshUptimeBadge();

    // ----- Periodic jobs -----
    setInterval(pingPresence, 12000);                                 // presence 12s
    setInterval(refreshUptimeBadge, 60000);                           // uptime widget 60s
    setInterval(() => neonDb.recordUptime(0).catch(() => {}), 60000); // record uptime 60s
    setInterval(() => {
        syncNeonActivations().catch(() => {});
        syncNeonReports().catch(() => {});
    }, 8000);                                                          // data sync 8s
    // Sesi login real-time: heartbeat + validasi ke server tiap 5 dtk (lihat user-session.js)

    initUI();
})();