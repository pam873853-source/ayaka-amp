/*
 * Ayaka Motion | ayakasync-am.my.id ©Ayaka
 * Notifikasi real-time "baru beli Plan" (Pro / Enterprise / Max / Ultimate / Tambah Limit).
 * Muncul dari atas layar di semua menu, dengan suara /assets/sounds/plan-notif.mp3.
 * Nama & email sudah disensor dari server (action getPlanFeed).
 */
(function () {
    var POLL_MS = 8000, SHOW_MS = 5000;
    var lastId = null, queue = [], showing = false, busy = false;
    var sound = new Audio('/assets/sounds/plan-notif.mp3');
    sound.preload = 'auto';
    sound.volume = 0.85;

    var PLAN_STYLE = {
        pro:        { ic: 'fa-bolt',         bg: '#60a5fa' },
        enterprise: { ic: 'fa-building',     bg: '#a78bfa' },
        max:        { ic: 'fa-fire',         bg: '#fb923c' },
        ultimate:   { ic: 'fa-gem',          bg: '#f472b6' },
        addon:      { ic: 'fa-circle-plus',  bg: '#34d399' }
    };

    // Browser butuh interaksi pertama sebelum audio boleh diputar
    var unlocked = false;
    function unlock() {
        if (unlocked) return;
        unlocked = true;
        var v = sound.volume; sound.volume = 0;
        sound.play().then(function () { sound.pause(); sound.currentTime = 0; sound.volume = v; })
            .catch(function () { sound.volume = v; unlocked = false; });
    }
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (e) { document.addEventListener(e, unlock, { passive: true }); });

    function visible() { return document.visibilityState === 'visible'; }
    function esc(t) { return String(t || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

    function box() {
        var b = document.getElementById('plan-feed-box');
        if (!b) { b = document.createElement('div'); b.id = 'plan-feed-box'; b.setAttribute('aria-live', 'polite'); document.body.appendChild(b); }
        return b;
    }

    function close(el) {
        if (el._closed) return; el._closed = true;
        el.classList.remove('is-in'); el.classList.add('is-out');
        setTimeout(function () { el.remove(); showing = false; next(); }, 380);
    }

    function show(item) {
        showing = true;
        var st = PLAN_STYLE[item.plan] || PLAN_STYLE.pro;
        var label = item.label || 'Plan';
        var el = document.createElement('div');
        el.className = 'plan-feed-toast';
        el.setAttribute('role', 'status');
        el.innerHTML = '<span class="plan-feed-ic" style="background:' + st.bg + '"><i class="fa-solid ' + st.ic + '"></i></span>' +
            '<div class="plan-feed-txt"><span class="plan-feed-tag">Pembelian Baru</span>' +
            '<p><b>' + esc(item.name) + '</b> baru membeli <b>' + esc(label) + '</b></p>' +
            '<small>' + esc(item.account) + (item.via ? ' · ' + esc(item.via) : '') + '</small></div>';
        el.addEventListener('click', function () { close(el); });
        box().appendChild(el);
        requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-in'); }); });
        try { sound.currentTime = 0; sound.play().catch(function () {}); } catch (e) {}
        if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
        setTimeout(function () { close(el); }, SHOW_MS);
    }
    function next() { if (!showing && queue.length && visible()) show(queue.shift()); }

    async function poll() {
        if (busy || (lastId !== null && !visible())) return;
        busy = true;
        try {
            var r = await fetch('/api/db', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'getPlanFeed', data: lastId === null ? {} : { sinceId: lastId } })
            });
            if (!r.ok) return;
            var j = await r.json();
            if (!j || !j.success) return;
            var first = lastId === null;
            lastId = Number(j.lastId) || 0;
            var fresh = (j.items || []).filter(function (it) { return !it.timestamp || Math.abs(Date.now() - it.timestamp) < 3 * 60000; });
            if (!first && fresh.length) { queue = queue.concat(fresh).slice(-5); next(); }
        } catch (e) { /* abaikan, coba lagi di putaran berikutnya */ }
        finally { busy = false; }
    }

    function start() {
        poll();
        setInterval(poll, POLL_MS);
        document.addEventListener('visibilitychange', function () { if (visible()) { poll(); next(); } });
    }
    // Uji tampilan tanpa pembelian sungguhan: buka console lalu jalankan AyakaPlanFeed.test('pro')
    window.AyakaPlanFeed = { test: function (plan) {
        var p = plan || 'pro';
        queue.push({ name: 'Ay*** Te**', account: 'ay***@gmail.com', plan: p, label: ({ pro: 'Plan Pro', enterprise: 'Plan Enterprise', max: 'Plan Max', ultimate: 'Plan Ultimate', addon: 'Tambah Limit' })[p] || 'Plan', via: 'QRIS' });
        next();
    } };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
