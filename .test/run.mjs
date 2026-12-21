// usage: node .test/run.mjs key 'a=1&b=2' [key2 'q'] ...  (atau file JSON berisi [[key,query],...])
import { routers } from '../api/_lib/routers.js';
import fs from 'fs';
let cases = [];
const a = process.argv.slice(2);
if (a[0] && a[0].endsWith('.json')) cases = JSON.parse(fs.readFileSync(a[0]));
else for (let i = 0; i < a.length; i += 2) cases.push([a[i], a[i + 1] || '']);
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const out = {};
await Promise.all(cases.filter(([k]) => !only || only.test(k)).map(async ([key, qs]) => {
  const fn = routers[key];
  if (!fn) { out[key] = { ok: false, info: 'TIDAK ADA ROUTE' }; return; }
  const query = Object.fromEntries(new URLSearchParams(qs));
  let code = 200, headers = {}, body;
  const res = { status(c) { code = c; return res; }, set(f, v) { if (typeof f === 'object') Object.assign(headers, f); else headers[f] = v; return res; },
    json(o) { body = o; return o; }, send(b) { body = b; return b; }, async stream(s, c, h) { code = c; headers = h; body = '[stream]'; } };
  const t = Date.now();
  try { await Promise.race([fn({ method: 'GET', query, body: {}, headers: {}, apiKey: 'amk_TEST', baseUrl: 'https://ayakasync-am.my.id/api/v1' }, res), new Promise((_, r) => setTimeout(() => r(new Error('TIMEOUT 45s')), 45000))]); }
  catch (e) { code = 599; body = { message: e.message }; }
  const isBuf = Buffer.isBuffer(body);
  const okk = code < 400 && (isBuf ? body.length > 500 : body?.status !== false);
  out[key] = { ok: okk, code, ms: Date.now() - t, info: isBuf ? `buffer ${headers['Content-Type']} ${body.length}B` : JSON.stringify(body?.result ?? body?.message ?? body).slice(0, 220) };
  if (isBuf && process.env.SAVE) fs.writeFileSync(`/tmp/out_${key.replace(/\W/g, '_')}.${(headers['Content-Type'] || 'x/bin').split('/')[1]}`, body);
}));
let pass = 0;
for (const k of Object.keys(out).sort()) { const r = out[k]; if (r.ok) pass++; console.log(`${r.ok ? 'PASS' : 'FAIL'} ${k} [${r.code} ${r.ms}ms] ${r.info}`); }
console.log(`\n${pass}/${Object.keys(out).length} lulus`);
if (process.env.REPORT) fs.writeFileSync(process.env.REPORT, JSON.stringify(out, null, 1));
process.exit(0);
