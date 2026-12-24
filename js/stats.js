// Statistik API real-time (menu Statistik di sidebar)
// Data dari GET /api/v1/stats, diperbarui tiap 5 detik saat menu dibuka
const POLL_MS = 5000;
let chart = null;
let timer = null;
let busy = false;

const $ = (id) => document.getElementById(id);
const fmt = (n) => Number(n || 0).toLocaleString('id-ID');
const hhmm = (t) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

function themeColors() {
    const c = getComputedStyle(document.documentElement);
    const dark = document.documentElement.dataset.theme === 'dark';
    return {
        ink: c.getPropertyValue('--ink').trim() || '#0a0a0a',
        paper: c.getPropertyValue('--paper').trim() || '#ffffff',
        muted: c.getPropertyValue('--t3').trim() || '#737373',
        fill: dark ? 'rgba(250,204,21,0.18)' : 'rgba(250,204,21,0.35)',
        grid: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'
    };
}

const STAT_IDS = ['stats-endpoints', 'stats-total', 'stats-today', 'stats-minute', 'stats-hour', 'stats-keys'];
const COUNT_DUR = 1800;   // durasi hitung dari 0 saat menu Statistik dibuka
const UPDATE_DUR = 700;   // durasi saat angka berubah ketika polling
const easeOutExpo = (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));

// Reset semua angka ke 0 supaya setiap kali menu dibuka angkanya dihitung ulang dari 0
function resetCounters() {
    STAT_IDS.forEach((id) => {
        const el = $(id);
        if (!el) return;
        if (el._raf) cancelAnimationFrame(el._raf);
        el._raf = null;
        el._target = 0;
        el.dataset.v = '0';
        el.dataset.fresh = '1';
        el.textContent = '0';
    });
}

function animateNumber(el, value) {
    if (!el) return;
    const to = Number(value || 0);
    // Kotak sedang di luar layar: simpan target, angka dihitung saat kotak terlihat lagi
    if (el._hidden) { el.dataset.v = String(to); el._target = to; return; }
    // Sedang menghitung ke angka yang sama, biarkan animasinya selesai
    if (el._raf && el._target === to) return;
    const from = el._raf ? Number(el._cur || 0) : Number(el.dataset.v || 0);
    const fresh = el.dataset.fresh === '1';
    el.dataset.fresh = '0';
    el.dataset.v = String(to);
    el._target = to;
    if (el._raf) { cancelAnimationFrame(el._raf); el._raf = null; }
    if (from === to) { el.textContent = fmt(to); return; }
    const dur = fresh ? COUNT_DUR : UPDATE_DUR;
    const t0 = performance.now();
    const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const cur = Math.round(from + (to - from) * easeOutExpo(p));
        el._cur = cur;
        el.textContent = fmt(cur);
        if (p < 1) { el._raf = requestAnimationFrame(step); }
        else {
            el._raf = null;
            el.classList.remove('stat-bump'); void el.offsetWidth; el.classList.add('stat-bump');
        }
    };
    el._raf = requestAnimationFrame(step);
}

// Hitung ulang dari 0 setiap kali kotak statistik masuk ke layar (scroll turun lalu naik lagi)
function playFromZero(el) {
    const to = Number(el.dataset.v || 0);
    if (el._raf) { cancelAnimationFrame(el._raf); el._raf = null; }
    el._cur = 0;
    el.dataset.v = '0';
    el.dataset.fresh = '1';
    el.textContent = '0';
    animateNumber(el, to);
}

function watchCounters() {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
            const el = en.target;
            if (en.isIntersecting) {
                if (el._hidden === false) return;
                el._hidden = false;
                playFromZero(el);
            } else {
                el._hidden = true;
                if (el._raf) { cancelAnimationFrame(el._raf); el._raf = null; }
                el.textContent = '0';
            }
        });
    }, { threshold: 0.35 });
    STAT_IDS.forEach((id) => { const el = $(id); if (el) io.observe(el); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchCounters);
else watchCounters();

function renderChart(series) {
    const canvas = $('stats-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    const labels = series.map(p => hhmm(p.t));
    const data = series.map(p => p.hits);
    const c = themeColors();
    if (chart) {
        chart.data.labels = labels;
        chart.data.datasets[0].data = data;
        chart.update();
        return;
    }
    chart = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: { labels, datasets: [{
            label: 'Request', data,
            borderColor: c.ink, backgroundColor: c.fill,
            borderWidth: 2, fill: true, tension: 0.35,
            pointRadius: 0, pointHoverRadius: 4, pointBackgroundColor: c.paper, pointBorderColor: c.ink
        }] },
        options: {
            responsive: true, maintainAspectRatio: false,
            animation: { duration: 400 },
            interaction: { mode: 'index', intersect: false },
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ` ${fmt(ctx.parsed.y)} request` } } },
            scales: {
                x: { grid: { display: false }, border: { display: false }, ticks: { maxTicksLimit: 6, font: { family: 'JetBrains Mono', size: 10 }, color: c.muted } },
                y: { beginAtZero: true, border: { display: false }, ticks: { precision: 0, font: { family: 'JetBrains Mono', size: 10 }, color: c.muted }, grid: { color: c.grid } }
            }
        }
    });
}

window.addEventListener('themechange', () => {
    if (!chart) return;
    const c = themeColors(), ds = chart.data.datasets[0];
    ds.borderColor = c.ink; ds.backgroundColor = c.fill; ds.pointBorderColor = c.ink; ds.pointBackgroundColor = c.paper;
    chart.options.scales.x.ticks.color = c.muted;
    chart.options.scales.y.ticks.color = c.muted;
    chart.options.scales.y.grid.color = c.grid;
    chart.update('none');
});

function renderLists(s) {
    const cat = $('stats-categories');
    if (cat) {
        cat.innerHTML = Object.entries(s.categories || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) =>
            `<span class="stats-chip"><b>${k}</b> ${v}</span>`).join('');
    }
    const top = $('stats-top');
    if (top) {
        const list = s.top_endpoints || [];
        const max = Math.max(1, ...list.map(x => x.hits));
        top.innerHTML = list.length ? list.map(x => `
            <div class="space-y-1">
                <div class="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <code class="truncate">${x.endpoint}</code><span class="font-mono">${fmt(x.hits)}</span>
                </div>
                <div class="stats-bar"><span style="width:${Math.max(4, Math.round(x.hits / max * 100))}%"></span></div>
            </div>`).join('')
            : '<p class="text-[11px] font-semibold text-gray-500">Belum ada request dalam 24 jam terakhir.</p>';
    }
}

async function refresh() {
    if (busy) return;
    busy = true;
    try {
        const r = await fetch('/api/v1/stats?minutes=60', { cache: 'no-store' });
        const j = await r.json();
        if (!r.ok || !j.result) throw new Error(j.message || `HTTP ${r.status}`);
        const s = j.result;
        animateNumber($('stats-endpoints'), s.total_endpoints);
        animateNumber($('stats-total'), s.total_requests);
        animateNumber($('stats-today'), s.requests_today);
        animateNumber($('stats-minute'), s.requests_this_minute);
        animateNumber($('stats-hour'), s.requests_last_hour);
        animateNumber($('stats-keys'), s.active_keys);
        renderChart(s.series || []);
        renderLists(s);
        const u = $('stats-updated');
        if (u) u.textContent = new Date().toLocaleTimeString('id-ID');
        const st = $('stats-live');
        if (st) { st.textContent = 'LIVE'; st.dataset.state = 'ok'; }
    } catch (e) {
        const st = $('stats-live');
        if (st) { st.textContent = 'OFFLINE'; st.dataset.state = 'err'; }
    } finally { busy = false; }
}

export function startStats() {
    resetCounters();
    refresh();
    if (!timer) timer = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, POLL_MS);
}
export function stopStats() {
    if (timer) { clearInterval(timer); timer = null; }
}

window.startStats = startStats;
window.stopStats = stopStats;
window.refreshStats = refresh;
