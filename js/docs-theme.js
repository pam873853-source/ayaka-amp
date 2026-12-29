/* Docs: pilihan gaya tampilan & warna aksen (disimpan di localStorage) */
(function () {
    var STYLES = ['default', 'neo', 'glass', 'liquid', 'pixel'];
    var ACCENTS = ['mono', 'red', 'purple', 'green', 'blue', 'pink'];
    var KS = 'ayaka-docs-style', KA = 'ayaka-docs-accent';
    function get(k, list, d) { try { var v = localStorage.getItem(k); return list.indexOf(v) > -1 ? v : d; } catch (e) { return d; } }
    function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    function loadPixelFont() {
        if (document.getElementById('font-press-start')) return;
        var l = document.createElement('link');
        l.id = 'font-press-start'; l.rel = 'stylesheet';
        l.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap';
        document.head.appendChild(l);
    }
    function apply(style, accent) {
        var v = document.getElementById('view-docs');
        if (!v) return;
        v.setAttribute('data-doc-style', style);
        v.setAttribute('data-doc-accent', accent);
        if (style === 'pixel') loadPixelFont();
        v.querySelectorAll('[data-doc-style-btn]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.docStyleBtn === style)); });
        v.querySelectorAll('[data-accent]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.accent === accent)); });
    }
    function init() {
        var v = document.getElementById('view-docs');
        if (!v) return;
        var style = get(KS, STYLES, 'default'), accent = get(KA, ACCENTS, 'mono');
        apply(style, accent);
        v.addEventListener('click', function (e) {
            var s = e.target.closest('[data-doc-style-btn]');
            var a = e.target.closest('[data-accent]');
            if (s) { style = s.dataset.docStyleBtn; set(KS, style); apply(style, accent); }
            else if (a) { accent = a.dataset.accent; set(KA, accent); apply(style, accent); }
            else if (e.target.closest('[data-doc-theme-reset]')) { style = 'default'; accent = 'mono'; set(KS, style); set(KA, accent); apply(style, accent); }
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
