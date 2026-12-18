// =======================================================
// QRIS DINAMIS
// Mengubah payload QRIS statis (merchant OLPI STORE) menjadi
// QRIS dinamis dengan nominal tertentu (tag 54) + CRC baru.
// =======================================================

// Payload asli hasil decode QR statis OLPI STORE (NMID ID1026559688191)
export const QRIS_STATIC_PAYLOAD =
    '00020101021126570011ID.DANA.WWW011893600915303359272702090335927270303UMI' +
    '51440014ID.CO.QRIS.WWW0215ID10265596881910303UMI5204654053033605802ID' +
    '5910OLPI STORE6012Kab. Sumbawa6105843856304A947';

export const QRIS_MERCHANT = { name: 'OLPI STORE', nmid: 'ID1026559688191', city: 'Kab. Sumbawa' };

// Masa berlaku QR dinamis (ms)
export const QRIS_TTL_MS = 2 * 60 * 1000;

export function crc16ccitt(str) {
    let crc = 0xFFFF;
    for (let i = 0; i < str.length; i++) {
        crc ^= str.charCodeAt(i) << 8;
        for (let j = 0; j < 8; j++) {
            crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
        }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
}

function tlv(tag, value) {
    return tag + String(value.length).padStart(2, '0') + value;
}

// Parse TLV level atas -> array [{tag, value}]
function parseTlv(payload) {
    const out = [];
    let i = 0;
    while (i + 4 <= payload.length) {
        const tag = payload.substr(i, 2);
        const len = parseInt(payload.substr(i + 2, 2), 10);
        const value = payload.substr(i + 4, len);
        out.push({ tag, value });
        i += 4 + len;
    }
    return out;
}

/**
 * Buat payload QRIS dinamis.
 * @param {number} amount nominal rupiah (bulat, > 0)
 * @param {string} [reference] ID pesanan (maks 25 char), masuk ke tag 62.05
 */
export function buildDynamicQris(amount, reference = '') {
    const amt = Math.round(Number(amount) || 0);
    if (amt <= 0) throw new Error('Nominal QRIS harus lebih dari 0');

    const fields = parseTlv(QRIS_STATIC_PAYLOAD).filter(f => f.tag !== '63' && f.tag !== '54' && f.tag !== '62');
    const out = [];
    for (const f of fields) {
        if (f.tag === '01') { out.push(tlv('01', '12')); continue; } // 12 = dinamis
        out.push(tlv(f.tag, f.value));
        if (f.tag === '53') out.push(tlv('54', String(amt)));     // nominal setelah currency
    }
    // Additional data: reference label
    const ref = String(reference || '').replace(/[^A-Za-z0-9.-]/g, '').slice(0, 25);
    let body = out.join('');
    // tag 62 harus sebelum 63 dan setelah 61
    if (ref) body += tlv('62', tlv('05', ref));
    body += '6304';
    return body + crc16ccitt(body);
}

export function parseRupiah(str) {
    if (typeof str === 'number') return Math.round(str);
    const digits = String(str || '').replace(/[^0-9]/g, '');
    return digits ? parseInt(digits, 10) : 0;
}

export function formatRupiah(n) {
    return 'Rp ' + Math.round(n).toLocaleString('id-ID');
}

/** Render QR ke data URL PNG via library qrcode-generator (global `qrcode`). */
export function renderQrDataUrl(text, cellSize = 6) {
    if (typeof window.qrcode !== 'function') throw new Error('Library QR belum termuat');
    const qr = window.qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    return qr.createDataURL(cellSize, 2 * cellSize);
}
