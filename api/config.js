import { turnstileEnabled, TS_SITE_KEY } from './_lib/guard.js';
import { oauthStatus } from './auth.js';

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
        appId: process.env.APP_ID || 'ayaka-motion-default',
        firebaseConfig: {},
        // Tombol Login dengan Google / GitHub aktif bila env OAuth sudah diisi
        oauth: oauthStatus(),
        // Site key Turnstile bersifat publik (aman dikirim ke browser)
        turnstileSiteKey: (await turnstileEnabled()) ? TS_SITE_KEY() : null
    });
}
