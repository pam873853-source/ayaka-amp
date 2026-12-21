// Shared Alight Motion helpers (dipakai oleh REST API v1)
export const AM_HEADERS = {
    "Content-Type": "application/json",
    "X-Android-Package": "com.alightcreative.motion",
    "X-Android-Cert": "ECA6BF91B8715A6F810ED0BBFC65B6CD578F52A8",
    "User-Agent": "Mozilla/5.0 (Linux; Android 15; Mobile)"
};

export const PRODUCTS = {
    '1y': 'am.full.sub.annual.19q4',
    '1m': 'am.full.sub.monthly',
    'am.full.sub.annual.19q4': 'am.full.sub.annual.19q4',
    'am.full.sub.monthly': 'am.full.sub.monthly'
};

export function extractOobCode(fullUrl) {
    if (!fullUrl) return null;
    try {
        let cleanUrl = String(fullUrl).replace(/&amp;/g, '&');
        // link bisa ter-encode berlapis (mis. %2526oobCode%253D) → decode sampai oobCode terlihat
        for (let i = 0; i < 4 && !/[?&]oobCode=/i.test(cleanUrl); i++) { try { const d = decodeURIComponent(cleanUrl); if (d === cleanUrl) break; cleanUrl = d; } catch (e) { break; } }
        const match = cleanUrl.match(/[?&]oobCode=([a-zA-Z0-9_-]+)/i) || cleanUrl.match(/oobCode=([a-zA-Z0-9_-]+)/i);
        if (match && match[1]) return match[1];
        return cleanUrl.trim();
    } catch (e) { return String(fullUrl).trim(); }
}

export async function sendMagicLink(email) {
    const API_KEY = process.env.AM_API_KEY;
    if (!API_KEY) throw Object.assign(new Error('AM API not configured'), { code: 503 });
    await fetch(`https://www.googleapis.com/identitytoolkit/v3/relyingparty/createAuthUri?key=${API_KEY}`, {
        method: 'POST', headers: AM_HEADERS,
        body: JSON.stringify({ identifier: email, continueUri: "http://localhost" })
    });
    const r = await fetch(`https://www.googleapis.com/identitytoolkit/v3/relyingparty/getOobConfirmationCode?key=${API_KEY}`, {
        method: 'POST', headers: AM_HEADERS,
        body: JSON.stringify({
            requestType: 6, email, androidInstallApp: true, canHandleCodeInApp: true,
            continueUrl: "https://alightcreative.com",
            androidPackageName: "com.alightcreative.motion", clientType: "CLIENT_TYPE_ANDROID"
        })
    });
    const txt = await r.text();
    if (!r.ok) {
        let msg = txt;
        try { msg = JSON.parse(txt)?.error?.message || txt; } catch (e) {}
        throw Object.assign(new Error(msg), { code: 400 });
    }
    return true;
}

export async function verifyAndApply(email, link, productId, orderPrefix = null) {
    const API_KEY = process.env.AM_API_KEY;
    const TOKEN = process.env.AM_TOKEN;
    const FIID = process.env.AM_FIREBASE_INSTANCE_ID_TOKEN;
    const ORDER_ID = orderPrefix || process.env.AM_ORDER_ID || 'GPA';
    const SKU_TYPE = process.env.AM_SKU_TYPE || 'subs';
    if (!API_KEY || !TOKEN) throw Object.assign(new Error('AM config missing'), { code: 503 });

    const oobCode = extractOobCode(link);
    if (!oobCode) throw Object.assign(new Error('Gagal mengekstrak oobCode dari link'), { code: 400 });

    const signinRes = await fetch(`https://www.googleapis.com/identitytoolkit/v3/relyingparty/emailLinkSignin?key=${API_KEY}`, {
        method: 'POST', headers: AM_HEADERS,
        body: JSON.stringify({ email, oobCode, clientType: "CLIENT_TYPE_ANDROID" })
    });
    const signinData = await signinRes.json().catch(() => ({}));
    if (!signinRes.ok || !signinData.idToken) {
        throw Object.assign(new Error('Verifikasi token gagal: ' + (signinData?.error?.message || 'link tidak valid / kedaluwarsa')), { code: 400 });
    }
    const orderId = ORDER_ID + '-' + Math.floor(10000 + Math.random() * 90000);
    const purchaseRes = await fetch('https://us-central1-alight-creative.cloudfunctions.net/verifyPurchase', {
        method: 'POST',
        headers: {
            "authorization": "Bearer " + signinData.idToken,
            "firebase-instance-id-token": FIID,
            "content-type": "application/json; charset=utf-8"
        },
        body: JSON.stringify({ data: { productId, token: TOKEN, skuType: SKU_TYPE, orderId } })
    });
    if (!purchaseRes.ok) throw Object.assign(new Error('Gagal menerapkan pembelian premium'), { code: 502 });
    return { email, productId, orderId };
}

export async function bulkGenerate(orderId) {
    const base = process.env.BULK_API_BASE_URL || 'https://api.izzxd.my.id/api/am/bulk-custom';
    const apikey = process.env.BULK_API_KEY || 'ayakasync';
    const r = await fetch(`${base}?orderId=${encodeURIComponent(orderId)}&apikey=${encodeURIComponent(apikey)}`);
    return r.json();
}
