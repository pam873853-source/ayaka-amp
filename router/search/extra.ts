/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Creator: AyakaSync
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Endpoint search tambahan (padanan /api/search BetaBotz): info gempa BMKG & jarak antar kota.
 */
import axios from 'axios';
import { ok, q, wrap, bad, Handler, UA } from '../_ayaka';

const BMKG = 'https://data.bmkg.go.id/DataMKG/TEWS/';
const fmt = (g: any) => ({ tanggal: g.Tanggal, jam: g.Jam, waktu: g.DateTime, magnitude: g.Magnitude, kedalaman: g.Kedalaman, koordinat: g.Coordinates, lintang: g.Lintang, bujur: g.Bujur, wilayah: g.Wilayah, potensi: g.Potensi || null, dirasakan: g.Dirasakan || null, shakemap: g.Shakemap ? BMKG + g.Shakemap : null });
const gempa: Handler = wrap(async (req, res) => {
    const jenis = (q(req, 'jenis', 'type') || 'terkini').toLowerCase();
    const file = jenis === 'terbaru' || jenis === 'm5' ? 'gempaterkini.json' : jenis === 'dirasakan' ? 'gempadirasakan.json' : 'autogempa.json';
    const { data } = await axios.get(BMKG + file, { timeout: 15000, headers: { 'User-Agent': UA } });
    const g = data?.Infogempa?.gempa; if (!g) throw new Error('Data BMKG tidak tersedia');
    return ok(res, Array.isArray(g) ? g.map(fmt) : fmt(g), 'Sukses (sumber: BMKG)');
});

async function geo(name: string) {
    const { data } = await axios.get('https://geocoding-api.open-meteo.com/v1/search', { params: { name, count: 1, language: 'id' }, timeout: 15000 });
    const g = data?.results?.[0]; if (!g) throw bad(`Lokasi '${name}' tidak ditemukan`);
    return { nama: `${g.name}${g.admin1 ? ', ' + g.admin1 : ''}, ${g.country}`, lat: g.latitude, lon: g.longitude };
}
const hav = (a: any, b: any) => { const R = 6371, r = (x: number) => x * Math.PI / 180; const dl = r(b.lat - a.lat), dn = r(b.lon - a.lon); const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const jarak: Handler = wrap(async (req, res) => {
    const from = q(req, 'from', 'dari'), to = q(req, 'to', 'ke');
    if (!from || !to) throw bad("Parameter 'from' dan 'to' wajib diisi, contoh: from=denpasar&to=surabaya");
    const [a, b] = await Promise.all([geo(from), geo(to)]);
    let rute: any = null;
    try {
        const { data } = await axios.get(`https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}`, { params: { overview: 'false' }, timeout: 15000 });
        const r = data?.routes?.[0];
        if (r) { const m = Math.round(r.duration / 60); rute = { jarak_km: +(r.distance / 1000).toFixed(1), durasi_menit: m, durasi: `${Math.floor(m / 60)} jam ${m % 60} menit` }; }
    } catch { }
    return ok(res, { dari: a, ke: b, jarak_lurus_km: +hav(a, b).toFixed(1), rute_mobil: rute, peta: `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${a.lat},${a.lon};${b.lat},${b.lon}` });
});

export const searchExtraRoutes: Record<string, Handler> = { gempa, jarak };
