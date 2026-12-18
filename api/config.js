export default function handler(req, res) {
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate');
    res.status(200).json({
        appId: process.env.APP_ID || 'ayaka-motion-default',
        firebaseConfig: {},
        // Site key Turnstile bersifat publik (aman dikirim ke browser)
        turnstileSiteKey: (process.env.TURNSTILE_SITE_KEY && process.env.TURNSTILE_SECRET_KEY) ? process.env.TURNSTILE_SITE_KEY : null
    });
}
