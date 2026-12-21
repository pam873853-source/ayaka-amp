/*
 * Ayaka Motion | ayakasync-am.my.id ©Ayaka
 * Slide horizontal untuk kartu Plan Free / Pro / Enterprise
 */
(function () {
    function init() {
        var track = document.getElementById('plan-slider');
        var dotsBox = document.getElementById('plan-dots');
        if (!track || !dotsBox || track.dataset.ready) return;
        track.dataset.ready = '1';
        var slides = Array.prototype.slice.call(track.querySelectorAll('.plan-slide'));
        var wrap = track.closest('.plan-slider-wrap');
        var prev = wrap.querySelector('[data-plan-prev]');
        var next = wrap.querySelector('[data-plan-next]');
        var label = document.createElement('span');
        label.className = 'plan-dot-label';
        var dots = slides.map(function (s, i) {
            var d = document.createElement('button');
            d.type = 'button'; d.className = 'plan-dot'; d.setAttribute('role', 'tab');
            d.setAttribute('aria-label', 'Plan ' + (s.dataset.planName || i + 1));
            d.addEventListener('click', function () { go(i); });
            dotsBox.appendChild(d);
            return d;
        });
        dotsBox.appendChild(label);
        var current = -1;

        function center(i) { var s = slides[i]; return s.offsetLeft - (track.clientWidth - s.offsetWidth) / 2; }
        function go(i, instant) {
            i = Math.max(0, Math.min(slides.length - 1, i));
            track.scrollTo({ left: center(i), behavior: instant ? 'auto' : 'smooth' });
        }
        function update() {
            var mid = track.scrollLeft + track.clientWidth / 2, best = 0, dist = Infinity;
            slides.forEach(function (s, i) { var d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid); if (d < dist) { dist = d; best = i; } });
            if (best === current) return;
            current = best;
            slides.forEach(function (s, i) { s.classList.toggle('is-active', i === best); s.setAttribute('aria-hidden', i === best ? 'false' : 'true'); });
            dots.forEach(function (d, i) { d.classList.toggle('is-active', i === best); d.setAttribute('aria-selected', i === best ? 'true' : 'false'); });
            label.textContent = 'Plan ' + (slides[best].dataset.planName || '');
            prev.disabled = best === 0; next.disabled = best === slides.length - 1;
        }
        var raf = 0;
        track.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
        prev.addEventListener('click', function () { go(current - 1); });
        next.addEventListener('click', function () { go(current + 1); });
        track.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
        });
        // Klik kartu yang belum aktif -> geser ke kartu itu
        slides.forEach(function (s, i) { s.addEventListener('click', function (e) { if (i !== current) { e.preventDefault(); e.stopPropagation(); go(i); } }, true); });
        window.addEventListener('resize', function () { if (current >= 0) go(current, true); });

        // Mulai dari Plan Pro (paling populer) saat tab Plan pertama kali terlihat
        var start = Math.max(0, slides.findIndex(function (s) { return s.dataset.planName === 'Pro'; }));
        var started = false;
        function kick() { if (started || !track.clientWidth) return; started = true; go(start, true); update(); }
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (en, ob) { if (en[0].isIntersecting) { kick(); ob.disconnect(); } }).observe(track);
        }
        update(); kick();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
