// Admin Panel: daftar pengunjung website secara real-time
// Data dari /api/db action "adminListVisitors", diperbarui tiap 5 detik selama Admin Panel terbuka.
const POLL_MS = 5000;
let timer = null, busy = false, mode = 'all';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function adminCred() { try { return JSON.parse(sessionStorage.getItem('ayaka-admin-cred') || 'null'); } catch (e) { return null; } }

const PAGE_LABEL = {
    landing: 'Landing page', dashboard: 'Home', aktivasi: 'Aktivasi', cdn: 'CDN', riwayat: 'Riwayat', docs: 'Docs',
    endpoint: 'Endpoint', laporan: 'Laporan', chat: 'Ayaka CS', bulk: 'Bulk Akun', plan: 'Pricing', redeem: 'Redeem Code',
    profil: 'Profil & Sesi', statistik: 'Statistik', admin: 'Admin Panel', adminlogin: 'Login Admin'
};

function device(ua) {
    ua = String(ua || '');
    let os = 'Perangkat lain', icon = 'fa-desktop';
    const and = ua.match(/Android\s*([\d.]+)?/i);
    if (and) { os = 'Android' + (and[1] ? ' ' + and[1].split('.')[0] : ''); icon = 'fa-mobile-screen'; }
    else if (/iPhone|iPod/i.test(ua)) { os = 'iPhone'; icon = 'fa-mobile-screen'; }
    else if (/iPad/i.test(ua)) { os = 'iPad'; icon = 'fa-tablet-screen-button'; }
    else if (/Windows/i.test(ua)) os = 'Windows';
    else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
    else if (/CrOS/i.test(ua)) os = 'ChromeOS';
    else if (/Linux/i.test(ua)) os = 'Linux';
    // Model HP Android (mis. "M2103K19PG" / "POCO M4 Pro") bila ada di user agent
    let model = '';
    const m = ua.match(/Android[^;)]*;\s*(?:[a-z]{2}[-_][a-z]{2};\s*)?([^;)]+?)(?:\sBuild|\))/i);
    if (m && !/^(K|wv|Linux|U)$/i.test(m[1].trim())) model = m[1].trim().slice(0, 24);
    let br = 'Browser';
    if (/EdgA?\//.test(ua)) br = 'Edge';
    else if (/OPR\/|Opera/.test(ua)) br = 'Opera';
    else if (/SamsungBrowser/.test(ua)) br = 'Samsung Internet';
    else if (/MiuiBrowser/.test(ua)) br = 'Mi Browser';
    else if (/FBAN|FBAV|Instagram|Line\//.test(ua)) br = 'In-app';
    else if (/Firefox\//.test(ua)) br = 'Firefox';
    else if (/Chrome\//.test(ua)) br = 'Chrome';
    else if (/Safari\//.test(ua)) br = 'Safari';
    if (/bot|crawler|spider|headless/i.test(ua)) { br = 'Bot'; icon = 'fa-robot'; }
    return { os, model, br, icon };
}

function ago(ms, now) {
    const s = Math.max(0, Math.round((now - ms) / 1000));
    if (s < 10) return 'baru saja';
    if (s < 60) return `${s} dtk lalu`;
    const m = Math.round(s / 60);
    if (m < 60) return `${m} mnt lalu`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} jam lalu`;
    return `${Math.round(h / 24)} hari lalu`;
}
const flag = (cc) => (/^[A-Z]{2}$/.test(cc || '') ? String.fromCodePoint(...[...cc].map(c => 127397 + c.charCodeAt(0))) : '');

function render(j) {
    const now = j.serverTime || Date.now();
    $('av-online') && ($('av-online').textContent = String(j.online || 0));
    $('av-online-users') && ($('av-online-users').textContent = String(j.onlineUsers || 0));
    $('av-total') && ($('av-total').textContent = String(j.total || 0));
    const fa = $('av-count-all'); if (fa) fa.textContent = String(j.total || 0);
    const fo = $('av-count-online'); if (fo) fo.textContent = String(j.online || 0);
    const list = $('av-list');
    if (!list) return;
    const rows = j.rows || [];
    if (!rows.length) {
        list.innerHTML = `<p class="av-empty">${mode === 'online' ? 'Belum ada pengunjung online saat ini.' : 'Belum ada pengunjung.'}</p>`;
        return;
    }
    list.innerHTML = rows.map(r => {
        const d = device(r.ua);
        const who = r.name
            ? esc(r.name) + (r.nameSrc === 'guess' ? ' <span class="av-id" title="Dicocokkan dari perangkat yang sama">(perkiraan)</span>' : '')
            : `Tamu <span class="av-id">#${esc(r.id)}</span>`;
        const plan = r.plan ? `<span class="av-plan">${esc(String(r.plan).toUpperCase())}</span>` : '';
        const loc = [r.city, r.country].filter(Boolean).map(esc).join(', ');
        const page = r.page ? (PAGE_LABEL[r.page] || esc(r.page)) : '-';
        return `<div class="av-row${r.online ? ' is-on' : ''}">
            <span class="av-dot" title="${r.online ? 'Online' : 'Offline'}"></span>
            <div class="av-main">
                <div class="av-top"><b class="av-name">${who}</b>${plan}<span class="av-time">${r.online ? 'Online' : 'Offline · ' + ago(r.lastSeen, now)}</span></div>
                ${r.email ? `<div class="av-sub">${esc(r.email)}</div>` : ''}
                <div class="av-meta">
                    <span><i class="fa-solid ${d.icon}"></i> ${esc(d.model || d.os)}${d.model ? ' · ' + esc(d.os) : ''} · ${esc(d.br)}</span>
                    <span><i class="fa-solid fa-location-dot"></i> ${flag(r.country)} ${loc || 'Lokasi tidak diketahui'}</span>
                    <span><i class="fa-regular fa-window-maximize"></i> ${page}</span>
                    ${r.ip ? `<span><i class="fa-solid fa-network-wired"></i> ${esc(r.ip)}</span>` : ''}
                    <span><i class="fa-regular fa-clock"></i> Pertama ${ago(r.firstSeen || r.lastSeen, now)} · ${r.visits || 1}x kunjungan</span>
                </div>
            </div>
        </div>`;
    }).join('');
}

function setLive(state, txt) {
    const el = $('av-live'); if (!el) return;
    el.dataset.state = state;
    const t = $('av-live-txt'); if (t) t.textContent = txt;
}

async function refresh() {
    if (busy) return;
    const cred = adminCred();
    if (!cred) { setLive('err', 'LOGIN'); return; }
    busy = true;
    try {
        const r = await fetch('/api/db', {
            method: 'POST', credentials: 'same-origin', cache: 'no-store',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'adminListVisitors', data: { ...cred, mode } })
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success === false) throw new Error(j.error || `HTTP ${r.status}`);
        render(j);
        setLive('ok', 'LIVE');
        const u = $('av-updated'); if (u) u.textContent = new Date().toLocaleTimeString('id-ID');
    } catch (e) {
        setLive('err', 'OFFLINE');
        const list = $('av-list');
        if (list && /Memuat/.test(list.textContent)) list.innerHTML = `<p class="av-empty">Gagal memuat pengunjung: ${esc(e.message)}. Mencoba lagi...</p>`;
    } finally { busy = false; }
}

function isAdminOpen() {
    const v = $('view-admin');
    return v && !v.classList.contains('hidden') && document.visibilityState === 'visible' && !!adminCred();
}
function start() {
    refresh();
    if (!timer) timer = setInterval(() => { if (isAdminOpen()) refresh(); else stop(); }, POLL_MS);
}
function stop() { if (timer) { clearInterval(timer); timer = null; } }

// Mulai saat Admin Panel terbuka, berhenti saat ditutup
function sync() { if (isAdminOpen()) { if (!timer) start(); } else stop(); }
const view = $('view-admin');
if (view) new MutationObserver(sync).observe(view, { attributes: true, attributeFilter: ['class'] });
document.addEventListener('visibilitychange', sync);
window.addEventListener('ayaka-admin-change', () => setTimeout(sync, 50));
sync();

document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#av-filter button[data-m]');
    if (!b) return;
    mode = b.dataset.m === 'online' ? 'online' : 'all';
    document.querySelectorAll('#av-filter button').forEach(x => x.classList.toggle('on', x === b));
    const list = $('av-list'); if (list) list.innerHTML = '<p class="av-empty">Memuat pengunjung...</p>';
    refresh();
});

window.refreshAdminVisitors = refresh;
