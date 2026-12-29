/* Animasi pencet menu bottom navigation.
 * 1. Saat ditekan  : cincin titik-titik (partikel) berputar muncul mengelilingi tombol.
 * 2. Saat dilepas  : partikel memencar, tombol melompat naik lalu memantul turun,
 *                    gelombang cincin melebar, dan warna aktif mengisi pelan-pelan.
 * Memakai elemen anak + Web Animations API, jadi aman walau setActiveTab()
 * mengganti className tombol. */
(function () {
    'use strict';
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var DOTS = 10;

    function ensureFx(btn) {
        var fx = btn.querySelector(':scope > .bn-fx');
        if (fx) return fx;
        fx = document.createElement('span');
        fx.className = 'bn-fx';
        fx.setAttribute('aria-hidden', 'true');
        var ring = '<span class="bn-ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/></svg></span>';
        var dots = '';
        for (var i = 0; i < DOTS; i++) {
            var a = (360 / DOTS) * i;
            dots += '<span class="bn-dot" style="--a:' + a + 'deg"></span>';
        }
        fx.innerHTML = ring + '<span class="bn-dots">' + dots + '</span>';
        btn.appendChild(fx);
        return fx;
    }

    function press(btn) {
        var fx = ensureFx(btn);
        fx.classList.remove('is-burst');
        void fx.offsetWidth;
        fx.classList.add('is-hold');
    }

    function release(btn) {
        var fx = btn.querySelector(':scope > .bn-fx');
        if (!fx || !fx.classList.contains('is-hold')) return;
        fx.classList.remove('is-hold');
        void fx.offsetWidth;
        fx.classList.add('is-burst');
        clearTimeout(fx.__t);
        fx.__t = setTimeout(function () { fx.classList.remove('is-burst'); }, 650);
    }

    function cancel(btn) {
        var fx = btn.querySelector(':scope > .bn-fx');
        if (fx) fx.classList.remove('is-hold');
    }

    function wave(btn) {
        var w = document.createElement('span');
        w.className = 'bn-wave';
        w.setAttribute('aria-hidden', 'true');
        btn.appendChild(w);
        w.addEventListener('animationend', function () { w.remove(); });
        setTimeout(function () { if (w.parentNode) w.remove(); }, 900);
    }

    function jump(btn) {
        if (!btn.animate) return;
        btn.getAnimations && btn.getAnimations().forEach(function (an) { if (an.id === 'bn-jump') an.cancel(); });
        var a = btn.animate([
            { transform: 'translateY(0) scale(1)', opacity: .6 },
            { transform: 'translateY(-11px) scale(1.06)', opacity: .85, offset: .35 },
            { transform: 'translateY(2px) scale(.96, 1.03)', opacity: 1, offset: .65 },
            { transform: 'translateY(-2px) scale(1.01)', offset: .82 },
            { transform: 'translateY(0) scale(1)', opacity: 1 }
        ], { duration: 560, easing: 'cubic-bezier(.3,.7,.3,1)' });
        a.id = 'bn-jump';
        var icon = btn.querySelector(':scope > i');
        if (icon && icon.animate) {
            icon.animate([
                { transform: 'scale(.7) rotate(-12deg)' },
                { transform: 'scale(1.2) rotate(6deg)', offset: .5 },
                { transform: 'scale(1) rotate(0)' }
            ], { duration: 480, easing: 'cubic-bezier(.3,.7,.3,1)' });
        }
    }

    function init() {
        var grid = document.querySelector('.bottom-nav .grid-cols-5');
        if (!grid || grid.__bnPress) return;
        grid.__bnPress = true;
        grid.classList.add('bn-press');
        if (reduce) return;

        var current = null;
        grid.addEventListener('pointerdown', function (e) {
            var btn = e.target.closest('button');
            if (!btn || !grid.contains(btn)) return;
            current = btn;
            press(btn);
        });
        ['pointerup'].forEach(function (ev) {
            document.addEventListener(ev, function () {
                if (current) { release(current); current = null; }
            });
        });
        ['pointercancel', 'blur'].forEach(function (ev) {
            window.addEventListener(ev, function () {
                if (current) { cancel(current); current = null; }
            });
        });
        grid.addEventListener('pointerleave', function () {
            if (current) { cancel(current); current = null; }
        });
        grid.addEventListener('click', function (e) {
            var btn = e.target.closest('button');
            if (!btn || !grid.contains(btn)) return;
            // Tunggu setActiveTab mengganti class aktif, lalu jalankan animasi lompat
            requestAnimationFrame(function () {
                jump(btn);
                wave(btn);
            });
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
