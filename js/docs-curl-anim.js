// =======================================================
// DOCS — animasi terminal cURL endpoint Alight Motion
// Mengetik perintah cURL ke Base URL Ayaka lalu menampilkan respon JSON.
// =======================================================
(function () {
    'use strict';

    const BASE = 'https://ayakasync-am.my.id/api/v1';
    const CREATOR = 'ayakaapi';
    const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';

    const STEPS = [
        {
            label: 'POST /am/send',
            cmd: [
                `curl -X POST "${BASE}/am/send" \\`,
                `  -H "X-API-Key: amk_xxxxxxxx" \\`,
                `  -H "Content-Type: application/json" \\`,
                `  -d '{"email":"kamu@gmail.com"}'`
            ],
            status: 'HTTP/2 200 · application/json · 812 ms',
            res: {
                status: true, code: 200, creator: CREATOR, channel: CHANNEL,
                message: 'Magic link berhasil dikirim. Cek inbox / spam Gmail lalu salin link-nya.',
                result: { email: 'kamu@gmail.com', next: 'GET /api/v1/am/verif', time_ms: 812 }
            }
        },
        {
            label: 'GET /am/verif',
            cmd: [
                `curl -X GET "${BASE}/am/verif?email=kamu%40gmail.com&link=https%3A%2F%2Falightcreative.com%2F%3FoobCode%3DXXXX&package=1y&order_id=AYAKA" \\`,
                `  -H "X-API-Key: amk_xxxxxxxx"`
            ],
            status: 'HTTP/2 200 · application/json · 2140 ms',
            res: {
                status: true, code: 200, creator: CREATOR, channel: CHANNEL,
                message: 'Aktivasi premium berhasil',
                result: { email: 'kamu@gmail.com', package: '1 Tahun Premium', product_id: 'am.full.sub.annual.19q4', order_id: 'AYAKA-48213', time_ms: 2140 }
            }
        }
    ];

    const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // Pewarnaan JSON sederhana (tokenize dulu, baru escape)
    function hlJson(obj) {
        const raw = JSON.stringify(obj, null, 2);
        return raw.replace(/("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?)|([^"\w-]+|[\w-]+)/g,
            (m, str, colon, bool, num, other) => {
                if (str) return colon ? `<span class="ct-k">${esc(str)}</span>${colon}` : `<span class="ct-s">${esc(str)}</span>`;
                if (bool) return `<span class="ct-b">${bool}</span>`;
                if (num) return `<span class="ct-n">${num}</span>`;
                return esc(m);
            });
    }

    // Pewarnaan perintah cURL
    function hlCmd(line) {
        let h = esc(line);
        h = h.replace(/^curl/, '<span class="ct-c">curl</span>')
            .replace(/(\s)(-X|-H|-d)(\s)/g, '$1<span class="ct-f">$2</span>$3')
            .replace(/\b(POST|GET)\b/, '<span class="ct-m">$1</span>')
            .replace(new RegExp(esc(BASE).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), '<span class="ct-u">$&</span>');
        return h;
    }

    const sleep = (ms) => new Promise(r => setTimeout(r, ms));

    function init(root) {
        const body = root.querySelector('.ct-body');
        const tabs = root.querySelectorAll('[data-ct-step]');
        const replay = root.querySelector('[data-ct-replay]');
        const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        let run = 0; // token untuk membatalkan animasi lama
        let visible = false;

        const setTab = (i) => tabs.forEach((t, k) => t.classList.toggle('on', k === i));

        function renderStatic(i) {
            const s = STEPS[i];
            body.innerHTML = `<div class="ct-line"><span class="ct-p">$</span> ${s.cmd.map(hlCmd).join('\n')}</div>`
                + `<div class="ct-stat"><i class="fa-solid fa-circle-check"></i> ${esc(s.status)}</div>`
                + `<pre class="ct-json">${hlJson(s.res)}</pre>`;
        }

        async function play(i, token) {
            const s = STEPS[i];
            setTab(i);
            body.innerHTML = '';
            const line = document.createElement('div');
            line.className = 'ct-line';
            line.innerHTML = '<span class="ct-p">$</span> <span class="ct-typed"></span><span class="ct-caret"></span>';
            body.appendChild(line);
            const typed = line.querySelector('.ct-typed');
            const full = s.cmd.join('\n');
            for (let n = 1; n <= full.length; n++) {
                if (token !== run) return false;
                typed.innerHTML = full.slice(0, n).split('\n').map(hlCmd).join('\n');
                const ch = full[n - 1];
                await sleep(ch === '\n' ? 140 : (ch === ' ' ? 18 : 11));
            }
            line.querySelector('.ct-caret').remove();
            if (token !== run) return false;

            const load = document.createElement('div');
            load.className = 'ct-load';
            load.innerHTML = '<span></span><span></span><span></span> menghubungi server Ayaka…';
            body.appendChild(load);
            await sleep(900);
            if (token !== run) return false;
            load.remove();

            const stat = document.createElement('div');
            stat.className = 'ct-stat ct-in';
            stat.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${esc(s.status)}`;
            body.appendChild(stat);

            const pre = document.createElement('pre');
            pre.className = 'ct-json';
            body.appendChild(pre);
            const rows = hlJson(s.res).split('\n');
            for (const r of rows) {
                if (token !== run) return false;
                const el = document.createElement('div');
                el.className = 'ct-row';
                el.innerHTML = r || ' ';
                pre.appendChild(el);
                body.scrollTop = body.scrollHeight;
                await sleep(70);
            }
            return true;
        }

        async function loop(start) {
            const token = ++run;
            if (reduce) { setTab(start); renderStatic(start); return; }
            let i = start;
            while (token === run) {
                if (!visible) { await sleep(400); continue; }
                const ok = await play(i, token);
                if (!ok) return;
                await sleep(3200);
                i = (i + 1) % STEPS.length;
            }
        }

        tabs.forEach((t, k) => t.addEventListener('click', () => loop(k)));
        if (replay) replay.addEventListener('click', () => {
            const cur = Array.from(tabs).findIndex(t => t.classList.contains('on'));
            loop(cur < 0 ? 0 : cur);
        });
        root.querySelector('[data-ct-copy]')?.addEventListener('click', async (e) => {
            const cur = Math.max(0, Array.from(tabs).findIndex(t => t.classList.contains('on')));
            const btn = e.currentTarget;
            try {
                await navigator.clipboard.writeText(STEPS[cur].cmd.join('\n'));
                btn.innerHTML = '<i class="fa-solid fa-check"></i>';
                if (window.showToast) window.showToast('Perintah cURL disalin');
                setTimeout(() => { btn.innerHTML = '<i class="fa-regular fa-copy"></i>'; }, 1200);
            } catch (er) { if (window.showToast) window.showToast('Gagal menyalin'); }
        });

        if ('IntersectionObserver' in window) {
            new IntersectionObserver((ents) => { ents.forEach(en => { visible = en.isIntersecting; }); }, { threshold: 0.2 }).observe(root);
        } else visible = true;

        renderStatic(0);
        loop(0);
    }

    function boot() { document.querySelectorAll('[data-curl-anim]').forEach(init); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
