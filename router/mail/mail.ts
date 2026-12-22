/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Email Generator (temp mail) — buat email sementara, baca inbox, ambil OTP & link verifikasi
 * Creator: AyakaSync (t.me/AyakaSync)
 * RestApis: ayakasync-am.my.id
 * Note: Endpoint mandiri (tidak terkait /am/send atau /am/verif). Semua request lewat server Ayaka
 *       (API key amk_ milik user). Provider: generator.email
 *
 * Endpoint (GET, semua di /api/v1):
 *   /mail/domains                       daftar domain aktif
 *   /mail/new     ?user=&domain=        buat email baru (random bila kosong)
 *   /mail/inbox   ?email=&page=         daftar pesan masuk
 *   /mail/read    ?email=&id=           baca isi pesan (teks, html, link, OTP, link verifikasi)
 *   /mail/otp     ?email=&wait=         ambil OTP / link verifikasi terbaru (wait = tunggu email baru, maks 50 dtk)
 *   /mail/delete  ?email=&id=           hapus satu pesan
 */
import { Request, Response } from '../_types';
import { GeneratorMail, MessageNotFoundError, TimeoutError } from './_genmail.js';

const CREATOR = 'AyakaSync';
const CHANNEL = 'https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o';
const EMAIL_RE = /^[a-z0-9][a-z0-9._+-]{0,24}@[a-z0-9.-]+\.[a-z0-9-]{2,}$/i;
const ID_RE = /^[A-Za-z0-9_-]{6,80}$/;
// Domain email publik tidak bisa dipakai sebagai inbox sementara
const PUBLIC_DOMAINS = /^(gmail|googlemail|yahoo|ymail|outlook|hotmail|live|msn|icloud|me|mac|aol|proton|protonmail|gmx|mail|yandex|zoho)\.[a-z.]+$/i;
const MAX_WAIT = 50; // batas maxDuration Vercel 60 dtk

type Handler = (req: Request, res: Response) => any;

const fail = (res: Response, code: number, message: string, extra: Record<string, any> = {}) =>
    res.status(code).json({ status: false, creator: CREATOR, channel: CHANNEL, message, ...extra });

const ok = (res: Response, message: string, result: any) =>
    res.status(200).json({ status: true, creator: CREATOR, channel: CHANNEL, message, result });

const pick = (req: Request, ...keys: string[]) => {
    for (const k of keys) {
        const v = req.body?.[k] ?? req.query?.[k];
        if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
    }
    return '';
};

const err = (status: number, message: string) => Object.assign(new Error(message), { status });

const wrap = (fn: Handler): Handler => async (req, res) => {
    try { return await fn(req, res); }
    catch (e: any) {
        if (e instanceof MessageNotFoundError) return fail(res, 404, 'Pesan tidak ditemukan di inbox ini');
        if (e instanceof TimeoutError) return fail(res, 408, e.message);
        const status = Number(e?.status) || (e?.name === 'TimeoutError' ? 504 : 502);
        const msg = String(e?.message || 'Gagal memproses email generator').replace(/generator\.email/gi, 'server mail');
        return fail(res, status, msg);
    }
};

const client = () => new GeneratorMail({ timeout: 20 });

function needEmail(req: Request) {
    const email = pick(req, 'email', 'mail').toLowerCase();
    if (!email) throw err(400, "Parameter 'email' diperlukan (contoh: ayaka123@phmail.us)");
    if (!EMAIL_RE.test(email)) throw err(400, "Parameter 'email' tidak valid");
    return email;
}

function needId(req: Request) {
    const id = pick(req, 'id', 'msg_id', 'message_id').split('/').pop() || '';
    if (!id) throw err(400, "Parameter 'id' diperlukan (id pesan dari /mail/inbox)");
    if (!ID_RE.test(id)) throw err(400, "Parameter 'id' tidak valid");
    return id;
}

// Link verifikasi / konfirmasi dari isi email (umum, semua layanan)
function verifyLink(links: { url: string }[] = []) {
    const hit = links.find(l => /oobCode=|__\/auth\/action|verif|confirm|activate|magic|token=|code=/i.test(l.url));
    return hit ? hit.url : null;
}

const slim = (m: any) => ({
    id: m.id, from: m.from, to: m.to, subject: m.subject, date: m.date,
    otp: m.otp, otps: m.otps, verify_link: verifyLink(m.links),
    body_text: m.body_text, body_html: m.body_html, links: m.links, attachments: m.attachments
});

export const mailRoutes: Record<string, Handler> = {
    'domains': wrap(async (_req, res) => {
        const d = await client().domains();
        return ok(res, 'Daftar domain email', { count: d.length, domains: d.map((x: any) => x.ascii) });
    }),

    'new': wrap(async (req, res) => {
        const user = pick(req, 'user', 'username').toLowerCase() || null;
        const domain = pick(req, 'domain').toLowerCase().replace(/^@+/, '') || null;
        if (user && !/^[a-z0-9][a-z0-9._+-]{0,24}$/.test(user)) throw err(400, "Parameter 'user' hanya huruf kecil/angka/._+- (maks 25, diawali huruf/angka)");
        if (domain && !/^[a-z0-9.-]+\.[a-z0-9-]{2,}$/.test(domain)) throw err(400, "Parameter 'domain' tidak valid");
        if (domain && PUBLIC_DOMAINS.test(domain)) throw err(400, `Domain '${domain}' tidak bisa dipakai. Pilih domain dari /mail/domains`);
        const gm = client();
        const email = await gm.newInbox(user, domain);
        const messages = await gm.listMessages();
        return ok(res, 'Email berhasil dibuat', { email, user: gm.user, domain: gm.domain, count: messages.length, messages });
    }),

    'inbox': wrap(async (req, res) => {
        const email = needEmail(req);
        const page = Math.max(1, Math.min(50, Number(pick(req, 'page')) || 1));
        const gm = client();
        await gm.setInbox(email);
        const messages = await gm.listMessages(page);
        return ok(res, messages.length ? 'Inbox' : 'Inbox kosong', { email, page, count: messages.length, messages });
    }),

    'read': wrap(async (req, res) => {
        const email = needEmail(req);
        const id = needId(req);
        const gm = client();
        await gm.setInbox(email);
        return ok(res, 'Isi pesan', slim(await gm.getMessage(id)));
    }),

    'otp': wrap(async (req, res) => {
        const email = needEmail(req);
        const wait = Math.max(0, Math.min(MAX_WAIT, Number(pick(req, 'wait')) || 0));
        const gm = client();
        await gm.setInbox(email);
        if (wait > 0) {
            // Tunggu email BARU (yang masuk setelah request ini) sampai `wait` detik
            const seen = new Set((await gm.listMessages()).map((m: any) => m.id));
            const deadline = Date.now() + wait * 1000;
            for (;;) {
                for (const s of await gm.listMessages()) {
                    if (seen.has(s.id)) continue;
                    seen.add(s.id);
                    const d = await gm.getMessage(s.id);
                    const link = verifyLink(d.links);
                    if (d.otp || link) return ok(res, 'OTP / link verifikasi ditemukan', { email, found: true, otp: d.otp, otps: d.otps, verify_link: link, message: slim(d) });
                }
                if (Date.now() >= deadline) return ok(res, `Belum ada email baru dalam ${wait} detik`, { email, found: false, otp: null, verify_link: null });
                await new Promise(r => setTimeout(r, 2500));
            }
        }
        // Tanpa wait: cari di pesan yang sudah ada (terbaru dulu)
        for (const s of (await gm.listMessages()).slice(0, 5)) {
            const d = await gm.getMessage(s.id);
            const link = verifyLink(d.links);
            if (d.otp || link) return ok(res, 'OTP / link verifikasi ditemukan', { email, found: true, otp: d.otp, otps: d.otps, verify_link: link, message: slim(d) });
        }
        return ok(res, 'Belum ada OTP / link verifikasi di inbox', { email, found: false, otp: null, verify_link: null });
    }),

    'delete': wrap(async (req, res) => {
        const email = needEmail(req);
        const id = needId(req);
        const gm = client();
        await gm.setInbox(email);
        if (!(await gm.listMessages()).some((m: any) => m.id === id)) throw err(404, 'Pesan tidak ditemukan di inbox ini');
        await gm.deleteMessage(id);
        return ok(res, 'Pesan berhasil dihapus', { email, id, deleted: true });
    })
};
