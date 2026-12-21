/*
 * Ayaka Motion | ayakasync-am.my.id ©Ayaka
 * Notifikasi real-time "baru aktivasi Premium" di menu Aktivasi.
 * Nama & email sudah disensor dari server (action getActivationFeed).
 */
(function () {
    var POLL_MS = 8000, SHOW_MS = 4500;
    var lastId = null, queue = [], showing = false, timer = null, busy = false;
    var sound = new Audio('/assets/sounds/premium-notif.mp3');
    sound.preload = 'auto';
    sound.volume = 0.8;

    // Browser butuh interaksi pertama sebelum audio boleh diputar
    var unlocked = false;
    function unlock() {
        if (unlocked) return;
        unlocked = true;
        var v = sound.volume; sound.volume = 0;
        sound.play().then(function () { sound.pause(); sound.currentTime = 0; sound.volume = v; })
            .catch(function () { sound.volume = v; unlocked = false; });
    }
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (e) { document.addEventListener(e, unlock, { once: false, passive: true }); });

    function activeView() {
        var v = document.getElementById('view-aktivasi');
        return !!v && !v.classList.contains('hidden') && document.visibilityState === 'visible';
    }

    function esc(t) { return String(t || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

    function box() {
        var b = document.getElementById('act-feed-box');
        if (!b) { b = document.createElement('div'); b.id = 'act-feed-box'; b.setAttribute('aria-live', 'polite'); document.body.appendChild(b); }
        return b;
    }

    function show(item) {
        showing = true;
        var el = document.createElement('div');
        el.className = 'act-feed-toast';
        el.setAttribute('role', 'status');
        el.innerHTML = '<span class="act-feed-ic"><i class="fa-solid fa-crown"></i></span>' +
            '<div class="act-feed-txt"><b>' + esc(item.name) + '</b> baru aktivasi Premium' +
            '<small>' + esc(item.account) + (item.type ? ' · ' + esc(item.type) : '') + '</small></div>';
        box().appendChild(el);
        requestAnimationFrame(function () { el.classList.add('is-in'); });
        try { sound.currentTime = 0; sound.play().catch(function () {}); } catch (e) {}
        setTimeout(function () {
            el.classList.remove('is-in'); el.classList.add('is-out');
            setTimeout(function () { el.remove(); showing = false; next(); }, 350);
        }, SHOW_MS);
    }
    function next() { if (!showing && queue.length && activeView()) show(queue.shift()); }

    async function poll() {
        if (busy) return;
        if (lastId !== null && !activeView()) return;
        busy = true;
        try {
            var r = await fetch('/api/db', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'getActivationFeed', data: lastId === null ? {} : { sinceId: lastId } })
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
        timer = setInterval(poll, POLL_MS);
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') poll(); });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
