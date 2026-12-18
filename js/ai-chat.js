import { showToast } from './utils.js';

// Prompt & aturan CS ada di server (api/ai-chat.js). Browser hanya mengirim pesan pelanggan.
const AVATAR = '/images/ayaka-logo.webp';
const ADMIN_WA = '6282339430604';
const SID_KEY = 'ayaka-cs-session';

const GREETING = `Selamat datang di Ayaka Sync, Kak 🌸

Ayaka siap membantu seputar aktivasi Alight Motion Premium, plan & limit, pembayaran QRIS, maupun kendala akun.

Silakan ceritakan apa yang bisa Ayaka bantu. Bila kendalanya belum terselesaikan, Ayaka akan memberikan kontak admin.`;

function newSessionId() { return 'ayk-cs-' + crypto.randomUUID(); }
function getSession() {
    try {
        let s = JSON.parse(sessionStorage.getItem(SID_KEY) || 'null');
        if (!s || !s.id) { s = { id: newSessionId(), started: false }; sessionStorage.setItem(SID_KEY, JSON.stringify(s)); }
        return s;
    } catch (e) { return { id: newSessionId(), started: false }; }
}
function saveSession(s) { try { sessionStorage.setItem(SID_KEY, JSON.stringify(s)); } catch (e) {} }

// Ubah tautan wa.me / URL menjadi link aman (tanpa innerHTML dari teks AI)
function fillText(p, text) {
    p.textContent = '';
    const re = /(https?:\/\/[^\s)]+)|(\+?62[\s-]?8\d{2}[\s-]?\d{3,4}[\s-]?\d{3,5})/g;
    let last = 0, m;
    while ((m = re.exec(text))) {
        if (m.index > last) p.appendChild(document.createTextNode(text.slice(last, m.index)));
        const a = document.createElement('a');
        const raw = m[0];
        a.href = m[1] ? raw : `https://wa.me/${raw.replace(/\D/g, '')}`;
        if (!/^https?:\/\//.test(a.href)) { p.appendChild(document.createTextNode(raw)); last = re.lastIndex; continue; }
        a.target = '_blank'; a.rel = 'noopener';
        a.className = 'underline font-black break-all';
        a.textContent = raw;
        p.appendChild(a);
        last = re.lastIndex;
    }
    if (last < text.length) p.appendChild(document.createTextNode(text.slice(last)));
}

function adminButton() {
    const a = document.createElement('a');
    a.href = `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent('Halo Admin Ayaka Sync, saya butuh bantuan.')}`;
    a.target = '_blank'; a.rel = 'noopener';
    a.className = 'cs-admin-btn';
    a.innerHTML = '<i class="fa-brands fa-whatsapp"></i> Chat Admin via WhatsApp';
    return a;
}

// Jaga-jaga: buang nomor/link WhatsApp dari teks AI; kontak admin cukup lewat tombol
function stripAdminContact(t) {
    let s = String(t || '');
    s = s.replace(/\[([^\]]*)\]\((?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)[^)]*\)/gi, '');
    s = s.replace(/(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\/[^\s)\]]*/gi, '');
    s = s.replace(/\+?\(?62\)?[\s.-]?8\d{1,3}(?:[\s.-]?\d{2,5}){2,3}|\b08\d{2}(?:[\s.-]?\d{3,5}){2}/g, '');
    s = s.replace(/\(\s*[\[\]()]*\s*\)/g, '').replace(/\[\s*\]/g, '');
    s = s.replace(/((?:nomor\s+)?(?:WhatsApp|WA)\s+Admin)[ \t]*:[ \t]*(?=$|\n|[.,])/gim, '$1: tombol "Chat Admin via WhatsApp" di bawah');
    s = s.replace(/[ \t]+([.,)])/g, '$1').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n');
    return s.trim();
}

function appendChatBubble(sender, text, isTyping = false, showAdmin = false) {
    const box = document.getElementById('ai-chat-messages');
    if (!box) return null;
    const wrapper = document.createElement('div');
    if (sender === 'user') {
        wrapper.className = "self-end max-w-[85%] min-w-0 bg-zinc-900 text-white border-2 border-black rounded-2xl rounded-tr-md p-3";
        wrapper.innerHTML = `<p class="text-xs font-semibold leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]"></p>`;
        wrapper.querySelector('p').textContent = text;
    } else {
        wrapper.className = "cs-row self-start max-w-[90%] min-w-0";
        wrapper.innerHTML = `
            <img src="${AVATAR}" alt="Ayaka" class="cs-ava" width="30" height="30">
            <div class="cs-bubble min-w-0">
                <span class="text-[9px] font-black uppercase text-black/60 block mb-0.5">Ayaka · CS Ayaka Sync</span>
                ${isTyping
                    ? `<div class="flex items-center gap-1.5 py-1"><span class="w-1.5 h-1.5 bg-black rounded-full animate-bounce"></span><span class="w-1.5 h-1.5 bg-black rounded-full animate-bounce" style="animation-delay:.15s"></span><span class="w-1.5 h-1.5 bg-black rounded-full animate-bounce" style="animation-delay:.3s"></span><span class="text-[10px] font-semibold text-gray-500 ml-1">Ayaka sedang mengetik…</span></div>`
                    : `<p class="text-xs font-semibold text-black leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]"></p>`}
            </div>`;
        if (!isTyping) {
            const hadContact = text.replace(/\D/g, '').includes(ADMIN_WA.slice(2)) || /wa\.me/i.test(text);
            text = stripAdminContact(text);
            fillText(wrapper.querySelector('p'), text);
            if (showAdmin || hadContact) wrapper.querySelector('.cs-bubble').appendChild(adminButton());
        }
    }
    box.appendChild(wrapper);
    box.scrollTop = box.scrollHeight;
    return wrapper;
}

function greet() {
    const box = document.getElementById('ai-chat-messages');
    if (!box) return;
    box.innerHTML = '';
    appendChatBubble('ai', GREETING);
}

window.resetAiChat = function() {
    saveSession({ id: newSessionId(), started: false });
    greet();
    showToast("Percakapan baru dengan Ayaka dimulai.", 'info');
};

// Pertanyaan cepat
window.askAyaka = function(q) {
    const input = document.getElementById('ai-chat-input');
    if (!input) return;
    input.value = q;
    window.handleSendAiChat();
};

window.handleSendAiChat = async function(e) {
    if (e) e.preventDefault();
    const inputEl = document.getElementById('ai-chat-input');
    const btnEl = document.getElementById('btn-send-ai');
    if (!inputEl) return;
    const userMessage = inputEl.value.trim().slice(0, 1000);
    if (!userMessage) return;

    inputEl.value = '';
    inputEl.disabled = true;
    if (btnEl) btnEl.disabled = true;

    appendChatBubble('user', userMessage);
    const typingBubble = appendChatBubble('ai', '', true);
    const sess = getSession();

    try {
        const response = await fetch('/api/ai-chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: userMessage, sessionId: sess.id, first: !sess.started })
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        typingBubble?.remove();
        if (data && data.status && data.result) {
            if (!data.filtered && !data.fallback) saveSession({ ...sess, started: true });
            appendChatBubble('ai', data.result, false, !!data.showAdmin);
        } else {
            appendChatBubble('ai', 'Mohon maaf, Kak, Ayaka belum bisa menjawab saat ini 🙏 Silakan coba lagi, atau hubungi admin lewat tombol di bawah.', false, true);
        }
    } catch (err) {
        console.error("Ayaka AI error:", err);
        typingBubble?.remove();
        appendChatBubble('ai', 'Mohon maaf, Kak, koneksi ke Ayaka sedang terganggu 🙏 Silakan coba beberapa saat lagi, atau hubungi admin lewat tombol di bawah.', false, true);
    } finally {
        inputEl.disabled = false;
        if (btnEl) btnEl.disabled = false;
        inputEl.focus();
    }
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', greet);
else greet();
