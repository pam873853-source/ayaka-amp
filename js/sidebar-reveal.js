/* Sidebar: Smooth Scroll Reveal (GSAP)
   - Saat sidebar dibuka: menu muncul berurutan (fade + naik halus), tanpa blok warna.
   - Saat menu di-scroll: item yang masuk/keluar tepi atas & bawah memudar dan bergeser halus,
     dua arah (scroll ke bawah maupun ke atas). Diputar ulang setiap kali sidebar dibuka. */
(function () {
    const drawer = document.getElementById('sidebar-drawer');
    if (!drawer || !window.gsap) return;
    const gsap = window.gsap;
    const menu = drawer.querySelector('.side-menu');
    if (!menu) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ZONE = 64;           // jarak (px) dari tepi tempat item mulai memudar
    const state = new WeakMap(); // el -> { intro: 0..1 }
    const items = () => Array.from(menu.children).filter(el => el.offsetParent !== null);
    const st = (el) => { let s = state.get(el); if (!s) { s = { intro: 1 }; state.set(el, s); } return s; };
    const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

    // Posisi item disimpan (diukur sekali saat sidebar dibuka / ukuran berubah).
    // Saat animasi & scroll hanya menulis transform/opacity, tanpa membaca layout tiap frame -> FPS stabil.
    let layout = null;
    function measure() {
        const list = items();
        const sameParent = list.length && list[0].offsetParent === menu;
        const base = sameParent ? 0 : menu.offsetTop;
        layout = { list, h: menu.clientHeight, sh: menu.scrollHeight, pos: list.map(el => ({ top: el.offsetTop - base, h: el.offsetHeight })) };
    }

    function render() {
        if (!layout) measure();
        const sTop = menu.scrollTop;
        const H = layout.h;
        const atTop = sTop <= 1;
        const atEnd = sTop + H >= layout.sh - 1;
        const list = layout.list;
        for (let i = 0; i < list.length; i++) {
            const el = list[i], p = layout.pos[i];
            const top = p.top - sTop, bottom = top + p.h;
            const fromBottom = atEnd ? 1 : clamp((H - top) / ZONE);
            const fromTop = atTop ? 1 : clamp(bottom / ZONE);
            const edge = reduce ? 1 : Math.min(fromBottom, fromTop);
            const intro = st(el).intro;
            const dir = fromBottom <= fromTop ? 1 : -1;  // bawah: naik dari bawah, atas: keluar ke atas
            const y = (1 - intro) * 22 + dir * (1 - edge) * 18;
            const o = (intro * (0.15 + 0.85 * edge)).toFixed(3);
            const tf = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${(0.94 + 0.06 * edge).toFixed(3)})`;
            // tulis hanya kalau berubah
            if (el._o !== o) { el._o = o; el.style.opacity = o; }
            if (el._tf !== tf) { el._tf = tf; el.style.transform = tf; }
        }
    }

    let raf = 0;
    const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
    menu.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', () => { layout = null; schedule(); });

    let tl = null;
    function hideAll() {
        if (tl) tl.kill();
        layout = null;
        items().forEach(el => { st(el).intro = 0; });
        render();
    }
    function play() {
        if (tl) tl.kill();
        measure();
        const list = layout.list;
        list.forEach(el => { st(el).intro = 0; });
        if (reduce) { list.forEach(el => { st(el).intro = 1; }); render(); return; }
        // hanya item yang terlihat yang diberi jeda berurutan, sisanya langsung siap untuk efek scroll
        tl = gsap.timeline({ delay: 0.1, onUpdate: render, onComplete: render });
        let k = 0;
        list.forEach((el, i) => {
            const p = layout.pos[i];
            const visible = p.top < layout.h && p.top + p.h > 0;
            tl.to(st(el), { intro: 1, duration: 0.55, ease: 'power3.out' }, visible ? (k++) * 0.045 : 0);
        });
        render();
    }

    // Item yang muncul/hilang (mis. Admin Panel) ikut dirender
    new MutationObserver(() => { layout = null; schedule(); }).observe(menu, { attributes: true, subtree: true, attributeFilter: ['class'] });

    const isOpen = () => !drawer.classList.contains('-translate-x-full');
    let wasOpen = isOpen();
    if (wasOpen) play(); else hideAll();
    new MutationObserver(() => {
        const open = isOpen();
        if (open && !wasOpen) { menu.scrollTop = 0; play(); }
        if (!open && wasOpen) setTimeout(() => { if (!isOpen()) hideAll(); }, 260);
        wasOpen = open;
    }).observe(drawer, { attributes: true, attributeFilter: ['class'] });
})();
