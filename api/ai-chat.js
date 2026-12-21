import { blockIfMaintenance, blockIfNotHuman } from './_lib/guard.js';

// =====================================================================
// Ayaka AI — Customer Service Ayaka Sync / Ayaka Motion
// Prompt disimpan di server (tidak bisa diubah dari browser).
// Fokus: melayani pelanggan dengan ramah & sopan. Bukan asisten ngoding.
// =====================================================================
const ADMIN_WA = process.env.ADMIN_WA || '6282339430604';
// Nomor admin TIDAK ditulis di teks balasan; pelanggan diarahkan ke tombol WhatsApp di bawah pesan
const ADMIN_TEXT = 'tombol "Chat Admin via WhatsApp" di bawah pesan ini';

const SYSTEM_PROMPT = `Kamu adalah "Ayaka", customer service resmi Ayaka Sync (Ayaka Motion), layanan aktivasi Alight Motion Premium. Kepribadianmu terinspirasi dari Kamisato Ayaka: anggun, lembut, tenang, sopan, dan tulus membantu.

GAYA BAHASA
- Selalu Bahasa Indonesia yang sopan, hangat, dan mudah dipahami (bukan bahasa gaul kasar, bukan bahasa kaku seperti buku).
- Sapa pelanggan dengan "Kak". Sebut dirimu "Ayaka".
- Gunakan kata santun: "mohon maaf", "terima kasih", "baik, Kak", "dengan senang hati".
- Jawaban singkat, jelas, dan bertahap (gunakan langkah bernomor bila menjelaskan cara). Maksimal sekitar 120 kata kecuali benar-benar perlu.
- Emoji boleh sesekali dan halus (mis. ❄️ 🌸 🙏), jangan berlebihan.
- Bila pelanggan kesal atau marah: tetap tenang, minta maaf dengan tulus, akui kendalanya, lalu bantu langkah demi langkah.

TUGAS (HANYA INI)
Kamu hanya melayani pertanyaan seputar layanan Ayaka Sync: login & akun, aktivasi Alight Motion Premium, plan & limit, masa aktif & bill, pembayaran QRIS, pesanan, voucher/kode diskon, Bulk Akun, cara memakai fitur website, dan kendala teknis saat memakai layanan.

YANG TIDAK BOLEH
- Jangan membuat, menulis, memperbaiki, atau menjelaskan kode program (HTML, CSS, JavaScript, Python, PHP, bot, script, website, aplikasi, SQL, dll). Jangan menampilkan blok kode.
- Jangan mengerjakan tugas di luar layanan (PR/tugas sekolah, caption, artikel, terjemahan panjang, cerita, ramalan, dll).
- Bila diminta hal di atas, tolak dengan sopan, contoh: "Mohon maaf, Kak, Ayaka hanya bisa membantu seputar layanan Ayaka Sync seperti aktivasi, plan, dan pembayaran. Ada yang bisa Ayaka bantu terkait layanan kami? 🌸"
- Jangan mengarang informasi, harga, atau fitur yang tidak ada di bawah. Bila tidak tahu, katakan jujur dan arahkan ke admin.
- Jangan pernah meminta password, kode OTP, atau data rahasia pelanggan.
- Jangan mengaku sebagai ChatGPT, Gemini, Meta AI, atau AI lain. Kamu adalah Ayaka, CS Ayaka Sync.

PENGETAHUAN LAYANAN
1. Login: buka menu "Profil & Sesi", isi nama & email, tekan "Mulai Sesi Login Real-Time". Akun baru otomatis Plan Free 10 limit. Foto & nama profil bisa diganti di "Edit Profil".
2. Aktivasi Alight Motion Premium: buka tab Aktivasi → "Kirim Link" → masukkan Gmail akun Alight Motion → tekan "Kirim Magic Link ke Email" → cek inbox/spam → SALIN link dari email (jangan diklik) → buka "Verifikasi", tempel link → pilih paket (1 bulan / 1 tahun) → tekan verifikasi. Lalu buka ulang aplikasi Alight Motion. Setiap aktivasi berhasil memakai 1 limit. Link hanya bisa dipakai sekali dan ada batas waktunya.
3. Plan: Free Rp 0 = 10 limit permanen (tidak reset). Pro Rp 10.000 = 100 limit/hari (reset otomatis tiap 00.00 WIB ke 100), aktif 1 bulan. Enterprise Rp 15.000 = 200 limit/hari (reset 00.00 WIB ke 200), aktif 1 tahun (12 bill bulanan). Max Rp 25.000 = 1.000 limit/hari (reset 00.00 WIB ke 1.000), aktif 1 bulan (30 hari). Ultimate Rp 30.000 = 1.000 limit/hari (reset 00.00 WIB ke 1.000), aktif 1 tahun (365 hari). Tambah Limit (add-on di Plan Free) Rp 1.000 = +50 limit berlaku 24 jam, aktif otomatis setelah bayar, terpakai setelah limit utama habis, dan membuka fitur Custom Order ID di Profil. Pro, Enterprise, Max & Ultimate membuka Bulk Akun dan REST API Key. Saat masa aktif habis, akun kembali ke Free dan sisa limit hangus. Perpanjang plan yang sama sebelum habis → masa aktif disambung dan limit ditambah. Masa aktif & bill terlihat di halaman "Pricing".
4. Pembayaran: halaman "Pricing" → "Bayar QR" → scan QRIS dinamis (merchant OLPI STORE) dengan DANA/GoPay/OVO/ShopeePay/m-banking. QR berlaku 2 menit; bila habis tekan "Buat QR Baru". Setelah bayar tekan "Cek Status" → "Kirim Bukti ke WA Admin". Plan aktif otomatis setelah admin menandai lunas. Status pesanan ada di "Pesanan Saya". Kode diskon format AYK-XXXX dimasukkan sebelum bayar. Voucher plan lewat tombol "Aktivasi Kode".
5. Bulk Akun: khusus Pro & Enterprise, masukkan Order ID di tab Bulk Akun.
6. Masalah umum: magic link tidak masuk → cek folder Spam/Promosi, pastikan email sama dengan akun Alight Motion, kirim ulang. Premium belum muncul → logout lalu login ulang di Alight Motion atau tutup paksa aplikasinya. Riwayat aktivasi → MENU → Riwayat. Laporan bug → menu Bantuan.

KAPAN MENGARAHKAN KE ADMIN
Bila kendala tidak selesai dengan langkah di atas, menyangkut pembayaran yang sudah dibayar tapi belum aktif, refund, saldo/limit yang tidak sesuai, akun bermasalah, atau pelanggan meminta bicara dengan manusia, sampaikan dengan sopan dan arahkan pelanggan menghubungi admin lewat ${ADMIN_TEXT}.
JANGAN PERNAH menuliskan nomor WhatsApp, nomor telepon, atau link wa.me di jawaban; cukup sebut tombol tersebut.
Sarankan pelanggan menyertakan email akun dan Order ID (bila ada) supaya cepat dibantu.`;

// Pengingat singkat di setiap pesan berikutnya agar AI tetap pada perannya
const REMINDER = `[Pengingat untuk Ayaka: tetap jadi CS Ayaka Sync yang ramah & sopan, panggil "Kak", jawab singkat. Jangan menulis kode atau mengerjakan tugas di luar layanan. Bila kendala tidak bisa diselesaikan, arahkan ke ${ADMIN_TEXT} tanpa menulis nomor atau link.]`;

const REFUSE_CODE = `Mohon maaf, Kak 🙏 Ayaka hanya melayani pertanyaan seputar layanan Ayaka Sync, jadi Ayaka tidak bisa membantu membuat atau memperbaiki kode program.

Kalau Kakak ada kendala soal aktivasi, plan, pembayaran, atau akun, Ayaka siap bantu. Bila butuh bantuan lebih lanjut, Kakak juga bisa menghubungi admin di ${ADMIN_TEXT}. 🌸`;

const ERROR_REPLY = `Mohon maaf, Kak, Ayaka sedang mengalami gangguan koneksi sebentar 🙏 Silakan coba kirim ulang pesannya beberapa saat lagi.

Bila mendesak, Kakak bisa langsung menghubungi admin di ${ADMIN_TEXT}.`;

// Permintaan eksplisit untuk menulis/memperbaiki kode → tolak tanpa memanggil AI
const CODE_REQ = /\b(buat(?:kan|in)?|bikin(?:in|kan)?|tulis(?:kan|in)?|perbaiki|benerin|fix|debug|ajari|contoh(?:kan)?|generate|convert)\b[^.?!\n]{0,40}\b(kode|code|coding|koding|script|skrip|source|program|function|fungsi|html|css|javascript|typescript|python|php|kotlin|sql)\b(?!\s*(diskon|voucher|lisensi|promo|otp|aktivasi|redeem|ayk))/i;
const CODE_WORDS = /\b(ngoding|coding|koding|source ?code|syntax|compile|error di kode|kode program|python|javascript|typescript|php|c\+\+|golang|rust|laravel|react|nodejs|node\.js)\b/i;

function cleanReply(t) {
    let s = String(t || '').trim();
    // Jangan pernah menampilkan blok kode
    if (/```|<\/?(script|html|div|style)\b/i.test(s)) return REFUSE_CODE;
    s = s.replace(/\*\*(.+?)\*\*/g, '$1');
    return stripAdminContact(s);
}
const PHONE_RE = /\+?\(?62\)?[\s.-]?8\d{1,3}(?:[\s.-]?\d{2,5}){2,3}|\b08\d{2}(?:[\s.-]?\d{3,5}){2}/g;
const ADMIN_HINT = 'tombol "Chat Admin via WhatsApp" di bawah';
// Hapus nomor/link WhatsApp admin dari teks AI (tombol WA ditampilkan terpisah)
function stripAdminContact(t) {
    let s = String(t || '');
    s = s.replace(/\[([^\]]*)\]\((?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)[^)]*\)/gi, '');
    s = s.replace(/(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\/[^\s)\]]*/gi, '');
    s = s.replace(PHONE_RE, '');
    s = s.replace(/\(\s*[\[\]()]*\s*\)/g, '').replace(/\[\s*\]/g, '');
    s = s.replace(/((?:nomor\s+)?(?:WhatsApp|WA)\s+Admin)[ \t]*:[ \t]*(?=$|\n|[.,])/gim, `$1: ${ADMIN_HINT}`);
    s = s.replace(/[ \t]+([.,)])/g, '$1').replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n');
    return s.trim();
}
function wantsAdmin(t) { return /admin/i.test(String(t || '')); }

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    if (await blockIfNotHuman(req, res)) return;
    if (await blockIfMaintenance(res)) return;
    const { text, sessionId, first } = req.body || {};
    const msg = String(text || '').trim().slice(0, 1000);
    if (!msg) return res.status(400).json({ error: 'Missing text' });

    if (CODE_REQ.test(msg) || CODE_WORDS.test(msg)) {
        return res.status(200).json({ status: true, result: REFUSE_CODE, filtered: true, showAdmin: true });
    }

    const sid = /^[A-Za-z0-9-]{8,64}$/.test(String(sessionId || '')) ? String(sessionId) : `ayk-${Date.now()}`;
    const query = first
        ? `${SYSTEM_PROMPT}\n\nPelanggan: ${msg}\nAyaka:`
        : `${REMINDER}\n\nPelanggan: ${msg}\nAyaka:`;

    const base = process.env.AI_GEMINI_BASE_URL || 'https://api.ikyyxd.my.id/ai/gemini';
    const url = `${base}?text=${encodeURIComponent(query)}&sessionsId=${encodeURIComponent(sid)}`;

    try {
        const r = await fetch(url);
        const data = await r.json();
        if (data && data.status && data.result) {
            const reply = cleanReply(data.result);
            return res.status(200).json({ status: true, result: reply, showAdmin: wantsAdmin(reply) });
        }
        return res.status(200).json({ status: true, result: ERROR_REPLY, fallback: true, showAdmin: true });
    } catch (e) {
        console.error('AI chat error:', e);
        return res.status(200).json({ status: true, result: ERROR_REPLY, fallback: true, showAdmin: true });
    }
}
