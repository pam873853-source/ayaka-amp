// =======================================================
// GSAP ScrollTrigger + Lenis smooth scrolling
// Animasi muncul saat scroll ke bawah DAN saat scroll ke atas (landing: dua arah penuh)
// =======================================================
(function () {
    if (!window.gsap || !window.ScrollTrigger) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true, limitCallbacks: true });

    const landing = document.getElementById('landing');
    const ldContent = landing ? landing.querySelector('.ld-content') : null;

    // Elemen yang punya scroll sendiri jangan di-hijack Lenis
    document.querySelectorAll('[class*="overflow-y-auto"], #ai-chat-messages, #activation-terminal-log, #sidebar-drawer, pre')
        .forEach(el => el.setAttribute('data-lenis-prevent', ''));

    // ---------- Smooth scroll ----------
    let appLenis = null, ldLenis = null;
    if (window.Lenis && !reduce) {
        appLenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1, smoothWheel: true, syncTouch: false, anchors: { offset: -190 } });
        appLenis.on('scroll', ScrollTrigger.update);
        if (landing && ldContent) {
            ldLenis = new Lenis({ wrapper: landing, content: ldContent, lerp: 0.12, smoothWheel: true, syncTouch: false });
            ldLenis.on('scroll', ScrollTrigger.update);
        }
        gsap.ticker.add(time => {
            const t = time * 1000;
            if (appLenis && !appLenis.isStopped) appLenis.raf(t);
            if (ldLenis && !ldLenis.isStopped) ldLenis.raf(t);
        });
        gsap.ticker.lagSmoothing(0);
        window.__appLenis = appLenis;
        window.__ldLenis = ldLenis;
        // pause app lenis saat landing terbuka
        let lastOpen = null;
        const syncLenis = () => {
            const open = document.documentElement.classList.contains('landing-open');
            if (open === lastOpen) return;
            lastOpen = open;
            if (open) { appLenis.stop(); ldLenis && ldLenis.start(); } else { appLenis.start(); ldLenis && ldLenis.stop(); }
        };
        new MutationObserver(syncLenis).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        syncLenis();
    }
    if (reduce) return;

    // ---------- Reveal helper (dua arah) ----------
    function reveal(el, opts = {}) {
        if (!el || el.dataset.gsapBound) return;
        el.dataset.gsapBound = '1';
        const scroller = opts.scroller || window;
        gsap.fromTo(el,
            { autoAlpha: 0, y: opts.y ?? 28 },
            {
                autoAlpha: 1, y: 0, force3D: true,
                duration: opts.duration ?? 0.6, delay: opts.delay ?? 0, ease: 'power2.out',
                scrollTrigger: {
                    trigger: el, scroller,
                    start: 'top 92%',
                    // Hanya sembunyi lagi saat di-scroll balik ke atas melewati titik awal.
                    // Tidak menghilang saat di-scroll ke bawah (section panjang seperti daftar bill tetap terlihat).
                    toggleActions: 'play none play reverse'
                }
            });
    }

    // ---------- Reveal dua arah (landing) ----------
    // Scroll ke bawah: muncul dari bawah. Scroll ke atas: muncul dari atas.
    // Elemen yang keluar layar disembunyikan lagi supaya animasi selalu terlihat di kedua arah.
    function reveal2(el, opts = {}) {
        if (!el || el.dataset.gsapBound) return;
        el.dataset.gsapBound = '1';
        const dy = opts.y ?? 32;
        const dur = opts.duration ?? 0.7;
        const delay = opts.delay ?? 0;
        gsap.set(el, { autoAlpha: 0, y: dy });
        const show = (fromY) => gsap.fromTo(el, { autoAlpha: 0, y: fromY }, { autoAlpha: 1, y: 0, duration: dur, delay, ease: 'power3.out', overwrite: true, force3D: true });
        const hide = (toY) => gsap.to(el, { autoAlpha: 0, y: toY, duration: 0.3, ease: 'power1.in', overwrite: true });
        ScrollTrigger.create({
            trigger: el, scroller: opts.scroller || window,
            start: 'top 92%', end: 'bottom 8%',
            onEnter: () => show(dy),
            onEnterBack: () => show(-dy),
            onLeave: () => hide(-dy),
            onLeaveBack: () => hide(dy)
        });
    }

    // ---------- LANDING ----------
    if (landing) {
        const S = landing;
        // Hero intro + parallax
        const heroKids = S.querySelectorAll('.ld-hero > *:not(h1)'); // h1 punya animasi per huruf sendiri
        // Intro sekali jalan; selesai → bersihkan style supaya teks selalu terlihat
        gsap.fromTo(heroKids, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.09, delay: 0.1, clearProps: 'opacity,transform' });
        // Parallax judul: hanya geser posisi (tidak menyentuh opacity) → saat scroll ke atas teks tetap muncul
        const h1 = S.querySelector('.ld-hero h1');
        if (h1) {
            const inner = document.createElement('span');
            inner.className = 'ld-h1-par';
            while (h1.firstChild) inner.appendChild(h1.firstChild);
            h1.appendChild(inner);
            gsap.fromTo(inner, { y: 0 }, { y: -60, ease: 'none', immediateRender: false,
                scrollTrigger: { trigger: '.ld-hero', scroller: S, start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
        }
        const track = S.querySelector('.ld-track');
        if (track) gsap.to(track, { x: -220, ease: 'none', scrollTrigger: { trigger: '.ld-marquee', scroller: S, start: 'top bottom', end: 'bottom top', scrub: 1 } });

        S.querySelectorAll('.ld-kicker, .ld-sec h2').forEach(el => reveal2(el, { scroller: S, y: 30 }));
        S.querySelectorAll('.ld-grid, .ld-steps, .ld-price').forEach(group => {
            [...group.children].forEach((el, i) => reveal2(el, { scroller: S, delay: (i % 3) * 0.08 }));
        });
        S.querySelectorAll('.ld-faq details, .ld-qris').forEach(el => reveal2(el, { scroller: S, y: 28 }));
        const final = S.querySelector('.ld-final');
        if (final) gsap.fromTo(final, { scale: 0.92, borderRadius: 48 }, { scale: 1, borderRadius: 28, ease: 'none', scrollTrigger: { trigger: final, scroller: S, start: 'top bottom', end: 'center center', scrub: true } });
    }

    // ---------- APP (view aktif) ----------
    function bindView() {
        const view = document.querySelector('main[id^="view-"]:not(.hidden)');
        if (!view) return;
        const items = view.matches('#view-endpoint')
            ? view.querySelectorAll(':scope > section, #endpoint-content > section:not(#doc-endpoints), #doc-endpoints > [data-anim], #doc-endpoints > a, :scope > button')
            : view.querySelectorAll(':scope > *');
        // Dashboard: animasi dua arah seperti landing (scroll ke bawah muncul dari bawah, scroll ke atas muncul dari atas)
        const twoWay = view.matches('#view-dashboard');
        items.forEach((el, i) => twoWay
            ? reveal2(el, { y: 28, duration: 0.6, delay: Math.min(i, 3) * 0.05 })
            : reveal(el, { delay: Math.min(i, 3) * 0.05 }));
        // grid di dalam section: stagger anak-anaknya
        view.querySelectorAll(':scope > section.grid').forEach(g => {
            if (g.dataset.gsapGrid) return;
            g.dataset.gsapGrid = '1';
            gsap.fromTo(g.children, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.07, ease: 'power3.out', force3D: true, scrollTrigger: { trigger: g, start: 'top 92%', end: 'bottom 8%', toggleActions: twoWay ? 'play reverse play reverse' : 'play none play reverse' } });
        });
    }

    // Refresh ScrollTrigger dikumpulkan jadi satu supaya tidak dihitung berulang saat ganti menu
    let lastRefresh = 0, rTimer = 0;
    function doRefresh() { lastRefresh = performance.now(); ScrollTrigger.refresh(); }
    function queueRefresh(ms) {
        clearTimeout(rTimer);
        rTimer = setTimeout(() => {
            const since = performance.now() - lastRefresh;
            if (since < 450) return queueRefresh(450 - since); // baru saja di-refresh, tunggu animasi tab selesai
            doRefresh();
        }, ms);
    }
    function refreshSoon() {
        requestAnimationFrame(() => { bindView(); doRefresh(); });
    }

    function patchTabs() {
        if (typeof window.setActiveTab !== 'function' || window.setActiveTab.__gsap) return false;
        const orig = window.setActiveTab;
        const patched = function (tab) {
            const r = orig.apply(this, arguments);
            if (appLenis) appLenis.scrollTo(0, { immediate: true });
            setTimeout(refreshSoon, 30);
            return r;
        };
        patched.__gsap = true;
        window.setActiveTab = patched;
        return true;
    }

    window.addEventListener('apidocs:ready', () => setTimeout(refreshSoon, 30));
    window.addEventListener('load', () => {
        patchTabs() || setTimeout(patchTabs, 500);
        bindView();
        ScrollTrigger.refresh();
    });
    // Saat landing ditutup / dibuka ulang
    let prevLanding = document.documentElement.classList.contains('landing-open');
    new MutationObserver(() => {
        const now = document.documentElement.classList.contains('landing-open');
        if (now !== prevLanding) { prevLanding = now; setTimeout(refreshSoon, 350); }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('themechange', () => queueRefresh(60));
    // Konten yang dimuat belakangan (bill, pesanan, endpoint) / <details> dibuka-tutup mengubah tinggi halaman:
    // hitung ulang posisi trigger supaya animasi tidak memakai posisi lama.
    if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(() => queueRefresh(200));
        document.querySelectorAll('main[id^="view-"]').forEach(v => ro.observe(v));
    }
    document.addEventListener('toggle', e => { if (e.target && e.target.tagName === 'DETAILS') queueRefresh(60); }, true);
})();
