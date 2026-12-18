# 🚀 AYAKA MOTION - Activation Console

Web app untuk aktivasi Alight Motion Premium otomatis, dengan AI chat, bulk generator, plan/limit system, dan dashboard Neo-Brutalism.

## 📁 Struktur Project

```
├── api/                 → Vercel Serverless Functions (API proxy)
├── css/                 → Styles
├── js/                  → Modular JavaScript (ES Modules)
├── images/              → Asset gambar (QR code)
├── index.html           → Entry point
├── vercel.json
├── package.json
├── .env.example
└── README.md
```

## 🛠️ Setup Lokal

### 1. Prasyarat
- Node.js 18+
- Akun [Vercel](https://vercel.com)
- Akun [Neon Tech](https://neon.tech) (Postgres)
- Project [Firebase](https://console.firebase.google.com) (Realtime DB)

### 2. Install

```bash
git clone <repo-url>
cd ayaka-motion
npm install
npm install -g vercel
```

### 3. Setup Environment Variables

Copy `.env.example` ke `.env.local`:

```bash
cp .env.example .env.local
```

Lalu isi semua variable dengan credentials Anda:

| Variable | Deskripsi |
|----------|-----------|
| `FIREBASE_*` | Config Web App Firebase |
| `NEON_DATABASE_URL` | Connection string Postgres Neon |
| `AM_API_KEY` | Alight Motion / Google Identity API key |
| `AM_TOKEN` | Purchase token Alight Motion |
| `AM_FIREBASE_INSTANCE_ID_TOKEN` | Firebase Instance ID token |
| `BULK_API_KEY` | API key bulk generator |
| `AI_GEMINI_BASE_URL` | Endpoint AI chat |

### 4. Siapkan Asset Gambar

Taruh file berikut di folder `images/`:
- `ayaka-store.png` → QR Code support/payment
- `ayaka-sync-qr.png` → QR Code pembayaran Plan (fallback ke `ayaka-store.png`)

### 5. Run Local

```bash
vercel dev
```

Buka `http://localhost:3000`

## ☁️ Deploy ke Vercel

```bash
vercel
vercel --prod
```

Atau connect repo ke Vercel Dashboard, lalu set Environment Variables di **Project Settings → Environment Variables**.

## 🔒 Keamanan

- Semua API key **hanya** ada di serverless functions (`/api/*`)
- Frontend hanya menerima Firebase config (public) via `/api/config`
- Neon DB diakses via `/api/db` proxy (bukan dari browser)
- AM token, bulk API key, AI key semuanya server-side

## 🎨 Fitur

- ✅ Magic Link activation flow (kirim + verifikasi)
- ✅ Plan / Limit system (Free 20, Pro 500, Enterprise 1000)
- ✅ Bulk Account Generator (Pro & Enterprise only)
- ✅ Ayaka Sync AI Chat (Gemini)
- ✅ Real-time Dashboard (Firestore snapshot + Neon)
- ✅ Real-time chart aktivasi 6 jam terakhir
- ✅ Live FPS tracker, latency, battery, uptime
- ✅ Neo-Brutalism UI + animated space background
- ✅ Report bugs (tersimpan di Neon DB)
- ✅ Redeem voucher code

## 🧪 Testing Redeem Code

| Kode | Plan |
|------|------|
| `AYAKAPRO500` atau `PRO-*` | Plan Pro (500 limit) |
| `AYAKAENT1000` atau `ENT-*` | Plan Enterprise (1000 limit) |

## 📝 Notes

- Login dulu di tab **Profil & Sesi** sebelum aktivasi (dapat Plan Free 20 limit)
- Data user disimpan di `localStorage` (key: `ayaka_user_account_v2`)
- Semua laporan & aktivasi tersimpan di Neon Postgres
- Firestore digunakan untuk realtime listeners (optional, fallback ke Neon)

## 📞 Support

WhatsApp: [https://whatsapp.com/channel/0029VbENXAJIt5s512xENd0Z]
## 🛡️ Verifikasi Cloudflare Turnstile

1. Buka Cloudflare Dashboard → **Turnstile** → **Add widget**, hostname `ayakasync-am.my.id`.
2. Isi env Vercel `TURNSTILE_SITE_KEY` dan `TURNSTILE_SECRET_KEY`, lalu redeploy.
3. Pengunjung wajib lolos verifikasi sebelum masuk. Token divalidasi server (`/api/turnstile`) lalu disimpan sebagai cookie HttpOnly 12 jam; endpoint aktivasi, AI, bulk dan `/api/db` menolak request tanpa cookie ini.

## 🔧 Maintenance real-time

Admin Panel → **Mode Maintenance**. Status disimpan di tabel `site_settings` (Neon). Semua klien mengecek `getSiteStatus` tiap 5 detik; saat aktif, endpoint aktivasi, pembayaran, AI, bulk dan REST API v1 mengembalikan `503`.

## 👥 Total pengunjung

Dihitung unik per perangkat di tabel `site_visitors` (lihat `db/schema.sql`). Perangkat baru = +1; refresh, tab baru, atau kunjungan ulang dari perangkat yang sama tidak menambah angka. Identitas memakai cookie HttpOnly `ayk_vid` (1 tahun) + ID localStorage, dengan cadangan hash IP+User-Agent 24 jam. Total = `SELECT COUNT(*) FROM site_visitors`.
