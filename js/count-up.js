// Animasi angka menghitung dari 0 untuk statistik landing page.
// Setiap kali kotak masuk ke layar (dibuka / scroll turun lalu naik lagi) angka dihitung ulang dari 0.
// Nilai yang ditulis script lain lewat textContent otomatis dipakai sebagai target baru.
(function () {
    var DUR = 1800, UPDATE_DUR = 700;
    var ease = function (p) { return p >= 1 ? 1 : 1 - Math.pow(2, -10 * p); };

    function parse(text) {
        var m = String(text || '').trim().match(/^([^\d-]*)(-?\d[\d.,]*)(.*)$/);
        if (!m) return null;
        var raw = m[2], fmt = { pre: m[1], suf: m[3], dec: 0, sep: '', point: '.' }, val;
        if (/^-?\d{1,3}([.,]\d{3})+$/.test(raw) && fmt.suf.indexOf('%') === -1) {
            fmt.sep = raw.match(/[.,]/)[0];
            val = Number(raw.replace(/[.,]/g, ''));
        } else if (/[.,]\d+$/.test(raw)) {
            fmt.point = raw.match(/[.,](?=\d+$)/)[0];
            fmt.dec = raw.split(fmt.point).pop().length;
            val = Number(raw.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.'));
        } else {
            val = Number(raw);
        }
        if (!isFinite(val)) return null;
        fmt.val = val;
        return fmt;
    }

    function format(f, v) {
        var s;
        if (f.dec) s = v.toFixed(f.dec).replace('.', f.point);
        else {
            s = String(Math.round(v));
            if (f.sep) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, f.sep);
        }
        return f.pre + s + f.suf;
    }

    function write(el, v) {
        var t = format(el._f, v);
        el._cur = v;
        el._own = t;
        if (el.textContent !== t) el.textContent = t;
    }

    function stop(el) { if (el._raf) { cancelAnimationFrame(el._raf); el._raf = null; } }

    function run(el, from, dur) {
        stop(el);
        var to = el._f.val, t0 = performance.now();
        if (from === to) { write(el, to); return; }
        var step = function (now) {
            var p = Math.min(1, (now - t0) / dur);
            write(el, from + (to - from) * ease(p));
            el._raf = p < 1 ? requestAnimationFrame(step) : null;
        };
        el._raf = requestAnimationFrame(step);
    }

    function onExternal(el) {
        var text = el.textContent;
        if (text === el._own) return;
        var f = parse(text);
        if (!f) { stop(el); el._f = null; el._own = text; return; }
        var changed = !el._f || el._f.val !== f.val;
        var oldF = el._f;
        el._f = f;
        if (!el._visible) { write(el, 0); return; }
        if (el._raf && !changed) { write(el, el._cur); return; } // biarkan animasi jalan
        if (!oldF || !el._played) { el._played = true; run(el, 0, DUR); return; }
        run(el, el._cur || 0, UPDATE_DUR);
    }

    var started = false;
    function init() {
        if (started) return;
        started = true;
        var els = document.querySelectorAll('.ld-stats b, [data-countup]');
        if (!els.length) return;
        var mo = new MutationObserver(function (list) {
            var seen = [];
            list.forEach(function (r) {
                var el = r.target.nodeType === 1 ? r.target.closest('.ld-stats b, [data-countup]') : r.target.parentElement && r.target.parentElement.closest('.ld-stats b, [data-countup]');
                if (el && seen.indexOf(el) === -1) { seen.push(el); onExternal(el); }
            });
        });
        var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                var el = en.target;
                if (en.isIntersecting) {
                    if (el._visible) return;
                    el._visible = true;
                    if (el._f) { el._played = true; run(el, 0, DUR); }
                } else {
                    el._visible = false;
                    el._played = false;
                    stop(el);
                    if (el._f) write(el, 0);
                }
            });
        }, { threshold: 0.35 }) : null;

        Array.prototype.forEach.call(els, function (el) {
            el._f = parse(el.textContent);
            el._visible = !io;
            if (el._f && io) write(el, 0);
            mo.observe(el, { childList: true, characterData: true, subtree: true });
            if (io) io.observe(el);
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
