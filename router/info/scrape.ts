/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint info pindahan dari github.com/pam873853-source/Scrape (scrape/info)
 */
import { ok, q, wrap, bad } from '../_ayaka';

const ZONES: Record<string, string> = { wib: 'Asia/Jakarta', wita: 'Asia/Makassar', wit: 'Asia/Jayapura' };
function zone(req: any) {
    const z = q(req, 'zona', 'tz', 'timezone') || 'wib';
    const tz = ZONES[z.toLowerCase()] || z;
    try { new Intl.DateTimeFormat('id-ID', { timeZone: tz }); } catch { throw bad(`Zona waktu "${z}" tidak valid. Contoh: wib, wita, wit, Asia/Tokyo`); }
    const label = Object.entries(ZONES).find(([, v]) => v === tz)?.[0]?.toUpperCase() || tz;
    return { tz, label };
}

export const infoWaktu = wrap(async (req, res) => {
    const { tz, label } = zone(req);
    const now = new Date();
    const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('id-ID', { timeZone: tz, ...o }).format(now);
    return ok(res, {
        zona: label, timezone: tz,
        waktu: f({ hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).replace(/\./g, ':'),
        lengkap: `${f({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} ${label}`,
        timestamp: now.getTime(), iso: now.toISOString()
    });
});

export const infoTanggal = wrap(async (req, res) => {
    const { tz, label } = zone(req);
    const now = new Date();
    const f = (o: Intl.DateTimeFormatOptions, loc = 'id-ID') => new Intl.DateTimeFormat(loc, { timeZone: tz, ...o }).format(now);
    let hijri = '';
    try { hijri = f({ day: 'numeric', month: 'long', year: 'numeric' }, 'id-ID-u-ca-islamic-umalqura'); } catch { /* abaikan */ }
    return ok(res, {
        zona: label, timezone: tz,
        tanggal: f({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        hari: f({ weekday: 'long' }), tanggal_angka: f({ day: '2-digit', month: '2-digit', year: 'numeric' }),
        hijriah: hijri
    });
});
