// =========================================================
// Pull-to-refresh kustom (pengganti refresh bawaan browser)
// - Tarik ke bawah  : panah ke bawah + teks "Tarik ke bawah"
// - Lewat batas     : panah ke atas  + teks "Lepaskan"
// - Dilepas         : spinner "Memuat ulang..." lalu reload
// =========================================================
(function () {
    'use strict';
    if (window.__pullRefresh) return;
    window.__pullRefresh = true;

    var THRESHOLD = 80;   // jarak (px) untuk memicu refresh
    var MAX_PULL = 130;   // jarak tarik maksimum
    var RESIST = 0.5;     // efek "berat" saat menarik

    var el = document.createElement('div');
    el.id = 'ptr';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
        '<div class="ptr-pill">' +
            '<span class="ptr-icon"><i class="fa-solid fa-arrow-down"></i></span>' +
            '<span class="ptr-text">Tarik ke bawah</span>' +
        '</div>';
    document.body.appendChild(el);
    var icon = el.querySelector('.ptr-icon');
    var text = el.querySelector('.ptr-text');

    var startY = 0, startX = 0, dist = 0, tracking = false, pulling = false, ready = false, busy = false;

    function setState(isReady) {
        if (isReady === ready) return;
        ready = isReady;
        el.classList.toggle('is-ready', ready);
        text.textContent = ready ? 'Lepaskan' : 'Tarik ke bawah';
        if (ready && navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
    }

    function render(d) {
        el.style.transform = 'translate(-50%,' + (d - 60) + 'px)';
        el.style.opacity = Math.min(1, d / 40);
    }

    function reset() {
        el.classList.add('ptr-anim');
        el.classList.remove('is-ready');
        ready = false; dist = 0;
        render(0);
        setTimeout(function () { el.classList.remove('ptr-anim'); text.textContent = 'Tarik ke bawah'; }, 300);
    }

    // Apakah ada elemen yang sedang ter-scroll (bukan di posisi paling atas)?
    function canPull(target) {
        if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) return false;
        if (document.documentElement.classList.contains('lenis-stopped')) return false;
        var n = target;
        while (n && n !== document.body && n !== document.documentElement) {
            if (n.nodeType === 1) {
                if (n.matches && n.matches('input[type=range], textarea, [data-no-ptr], .no-ptr')) return false;
                if (n.scrollTop > 0) {
                    var oy = getComputedStyle(n).overflowY;
                    if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') return false;
                }
            }
            n = n.parentNode;
        }
        return true;
    }

    document.addEventListener('touchstart', function (e) {
        if (busy || e.touches.length !== 1) { tracking = false; return; }
        tracking = canPull(e.target);
        pulling = false;
        startY = e.touches[0].clientY;
        startX = e.touches[0].clientX;
    }, { passive: true });

    document.addEventListener('touchmove', function (e) {
        if (!tracking || busy) return;
        var dy = e.touches[0].clientY - startY;
        var dx = e.touches[0].clientX - startX;
        if (!pulling) {
            // Mulai hanya bila gerakan dominan vertikal ke bawah
            if (dy < 6 || Math.abs(dx) > Math.abs(dy)) { if (Math.abs(dx) > 10 || dy < -6) tracking = false; return; }
            if (!canPull(e.target)) { tracking = false; return; }
            pulling = true;
            startY = e.touches[0].clientY;
            dy = 0;
            el.classList.add('is-visible');
        }
        if (e.cancelable) e.preventDefault();
        dist = Math.max(0, Math.min(MAX_PULL, dy * RESIST));
        render(dist);
        setState(dist >= THRESHOLD);
    }, { passive: false });

    function end() {
        if (!pulling) { tracking = false; return; }
        tracking = pulling = false;
        if (ready) {
            busy = true;
            el.classList.add('ptr-anim', 'is-loading');
            el.classList.remove('is-ready');
            icon.innerHTML = '<i class="fa-solid fa-rotate-right"></i>';
            text.textContent = 'Memuat ulang...';
            render(THRESHOLD);
            setTimeout(function () { location.reload(); }, 450);
        } else {
            reset();
        }
    }
    document.addEventListener('touchend', end, { passive: true });
    document.addEventListener('touchcancel', end, { passive: true });
})();
