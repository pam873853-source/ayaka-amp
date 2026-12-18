/* Sidebar: Block Reveal Text + Text Mask Reveal (GSAP)
   Animasi diputar ulang setiap kali sidebar dibuka (permanen, tidak hanya sekali). */
(function () {
    const drawer = document.getElementById('sidebar-drawer');
    if (!drawer || !window.gsap) return;
    const gsap = window.gsap;

    // Teks yang dianimasikan: label menu + brand + label kartu bawah (badge dinamis tidak disentuh)
    const SEL = [
        '#sidebar-drawer .space-y-2\\.5.pt-1 > button > span',
        '#sidebar-drawer .space-y-2\\.5.pt-1 > button > div > span',
        '#sidebar-drawer .border-b-2 .flex-col > span',
        '#sidebar-drawer .mono-label'
    ].join(',');

    const items = [];
    document.querySelectorAll(SEL).forEach((el) => {
        if (el.id || el.dataset.rv || !el.textContent.trim()) return;
        const txt = el.textContent.trim();
        el.dataset.rv = '1';
        el.textContent = '';
        const mask = document.createElement('span');
        mask.className = 'rv-mask';
        const line = document.createElement('span');
        line.className = 'rv-line';
        const a = document.createElement('span'); a.textContent = txt;
        const b = document.createElement('span'); b.textContent = txt; b.setAttribute('aria-hidden', 'true');
        line.append(a, b);
        const block = document.createElement('span');
        block.className = 'rv-block';
        mask.append(line, block);
        el.appendChild(mask);
        el.setAttribute('aria-label', txt);
        items.push({ el, mask, line, block, btn: el.closest('button, a') });
    });
    if (!items.length) return;

    const icons = drawer.querySelectorAll('.space-y-2\\.5.pt-1 > button i, .space-y-2\\.5.pt-1 > button img');
    let tl = null;

    function hideAll() {
        if (tl) tl.kill();
        gsap.set(items.map(i => i.line), { yPercent: 50 });          // teks tersembunyi di bawah mask
        gsap.set(items.map(i => i.block), { scaleX: 0, transformOrigin: 'left center' });
        gsap.set(icons, { scale: 0.4, autoAlpha: 0, rotate: -20 });
    }

    function play() {
        hideAll();
        tl = gsap.timeline({ delay: 0.12 });
        items.forEach((it, i) => {
            const t = i * 0.055;
            // 1) Block reveal: blok menyapu dari kiri
            tl.to(it.block, { scaleX: 1, duration: 0.32, ease: 'power3.inOut' }, t)
            // 2) Text mask reveal: teks naik dari balik mask saat blok menutup
              .set(it.line, { yPercent: 0 }, t + 0.32)
              .fromTo(it.line, { yPercent: 50 }, { yPercent: 0, duration: 0.5, ease: 'expo.out', immediateRender: false }, t + 0.3)
            // 3) Blok membuka ke kanan
              .set(it.block, { transformOrigin: 'right center' }, t + 0.32)
              .to(it.block, { scaleX: 0, duration: 0.34, ease: 'power3.inOut' }, t + 0.34);
        });
        tl.to(icons, { scale: 1, autoAlpha: 1, rotate: 0, duration: 0.45, ease: 'back.out(2)', stagger: 0.05 }, 0.2);
    }

    // Hover / sentuh: teks bergulir di dalam mask (masking roll)
    items.forEach((it) => {
        if (!it.btn) return;
        const roll = (up) => gsap.to(it.line, { yPercent: up ? -50 : 0, duration: 0.45, ease: 'expo.out', overwrite: 'auto' });
        it.btn.addEventListener('mouseenter', () => roll(true));
        it.btn.addEventListener('mouseleave', () => roll(false));
        it.btn.addEventListener('touchstart', () => { roll(true); setTimeout(() => roll(false), 380); }, { passive: true });
    });

    // Putar setiap kali sidebar terbuka (deteksi lewat class, tidak bergantung ke fungsi lain)
    const isOpen = () => !drawer.classList.contains('-translate-x-full');
    let wasOpen = isOpen();
    hideAll();
    if (wasOpen) play();
    new MutationObserver(() => {
        const open = isOpen();
        if (open && !wasOpen) play();
        if (!open && wasOpen) setTimeout(() => { if (!isOpen()) hideAll(); }, 260);
        wasOpen = open;
    }).observe(drawer, { attributes: true, attributeFilter: ['class'] });
})();
