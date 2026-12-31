import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as moduleExports from './iloveimg.mjs';
import {
  SITE,
  BASE_URL,
  API_VERSION,
  UPSCALE_TOOL,
  SCALES,
  DEFAULT_SCALE,
  TIERS,
  MAX_INPUT_BYTES,
  TOOL_PAGES,
  ENDPOINTS,
  IloveimgError,
  sniffImage,
  parseConfig,
  workerUrl,
  pickWorker,
  clearPageCache,
  getToolPage,
  getSp,
  upload,
  upscale,
  default as iloveimg
} from './iloveimg.mjs';

const run = [];
const section = (name) => run.push({ type: 'header', name });
const test = (name, fn) => run.push({ type: 'test', name, fn });

let calls = [];
let queue = [];
const originalFetch = globalThis.fetch;

const mockFetch = async (url, init = {}) => {
  const call = { url: String(url), method: init.method ?? 'GET', headers: init.headers ?? {}, body: init.body ?? null };
  calls.push(call);
  const next = queue.shift();
  if (!next) throw new Error(`unexpected fetch: ${call.method} ${call.url}`);
  if (typeof next === 'function') return next(call);
  return next;
};

function reset() {
  calls = [];
  queue = [];
  globalThis.fetch = mockFetch;
}

function restore() {
  globalThis.fetch = originalFetch;
}

function reply(payload, status = 200) {
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return {
    ok: status >= 200 && status < 300,
    status,
    url: 'https://www.iloveimg.com/',
    headers: new Headers({ 'content-type': 'application/json' }),
    text: async () => text,
    json: async () => JSON.parse(text)
  };
}

function replyBinary(buffer, contentType = 'image/jpeg') {
  const ab = new ArrayBuffer(buffer.length);
  new Uint8Array(ab).set(buffer);
  return {
    ok: true,
    status: 200,
    url: 'https://api1g.iloveimg.com/',
    headers: new Headers({ 'content-type': contentType }),
    text: async () => '',
    arrayBuffer: async () => ab
  };
}

const FXJ_B64 = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAQDAwMDAgQDAwMEBAQFBgoGBgUFBgwICQcKDgwPDg4MDQ0PERYTDxAVEQ0NExoTFRcYGRkZDxIbHRsYHRYYGRj/2wBDAQQEBAYFBgsGBgsYEA0QGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBj/wAARCAAkADADASIAAhEBAxEB/8QAGgAAAQUBAAAAAAAAAAAAAAAABwADBAUGCP/EADEQAAEDAgQFAgUDBQAAAAAAAAECAxEABAUGITESEyJBUWFxBxQy4fAWI5EkgbHR8f/EABoBAAEFAQAAAAAAAAAAAAAAAAcBBAUGCAL/xAAtEQABAwIEAwYHAAAAAAAAAAABAAIDBBEFBiFRMWFxEhMiI0GBNJGxwdHw8f/aAAwDAQACEQMRAD8AvrfF1XeFpQNxBBSPUjUxUf5tTEXKyh0JgBRJMHbQRrQV/XK7GzgreWVJlfUT1dzpTVrn25urkOOPOIbWOEpWSqBB/wA1AU+F1UTS468kglghl8p19wjViDD1zYqu2VtgFJKmwRIBEwR+d6HmOWg+aeUoKOoHDqShUaeagWudiGXGngQVpkLSZ4++v3rJZpzbdKUCys8xShuNpGxM7U5po5y67TZS8VU1zT2LNPpbRM3lzirF5zWDynEd0Ebennf/AJVs1nN9hhhrE0t8PDCVDRW4Mjv71j8LxkB8OdLrQMBBO596tcTeReWquQlISlPE5wnaTrv9tqtlBjEcgEFSbn0Sw5lnae7Ou+/9VdnPLeJYTcuvXAu+RxgJIWEiI+1UanWri1T8k8UrBhSlOQTGuwO2u/8AqulfidlWyVdXNqQloc8kNLJVGnoZ9fFc0Y7hlxg5Utk8BjVvWB/I3rvCayJ8TTKdR++6fYjl+JjWzlluY4FPs312LtoXFwhrhWIBc7yBPr96ImC4NhWPMAu29ukgFRWlMSdvX8mg8zf275QtRHP0gKGxn22kUUcmYw1a2LBuHW+YUK6ye09gP4p4aOmrvLgtfbgqfibo6a4cdD1+2oU27+EF80+Lu2a4ggAls7mdPpAjz7VIZyfcsodbLPAVmFoI38xA0oq5Xx+2v7pFndF1SgSZXCSdJG4Hcdq1OL5TtStq6bb6HElfSlQUfHekr8tvpwH2FwEKMRzTLSTgsd4h8iOpsq3PiEqxy7QoA8LkJVGokT+e1czZytGW718Jn6EwSZjqIpUqHWHPcIjrstiyfB26fVCjGE/1LCgtQJM7+RNbLKT7zbzSA4SlzpUlWo0MUqVWjC3EP0KB2aeL/dH7KpKouif3WiUpUPBFGzLl6/c2i7Z5XEkISJ1mNO/96VKiHH4ie1qs8ZnFy48vyv/Z';
const FXJ_BYTES = Buffer.from(FXJ_B64, 'base64');
const JPEG_FIX = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x01, 0x2c, 0x00, 0x60, 0xff, 0xd9]);
const FIX_HTML = '<!doctype html><script>var ilovepdfConfig = {"action":"tool","tool":"upscaleimage","site":"iloveimg","token":"tok999","servers":["api9g","api1g"],"downloadUrl":"/download","level":"user"}; ilovepdfConfig.taskId = \'fixtask456\';</script>';
const FIX_CONFIG = { token: 'tok123', taskId: 'task123', servers: ['api1g', 'api2g', 'api3g'], site: 'iloveimg', downloadUrl: '/download', tool: 'upscaleimage' };

section('constants');
test('base constants', () => {
  assert.equal(SITE, 'iloveimg');
  assert.equal(BASE_URL, 'https://www.iloveimg.com');
  assert.equal(API_VERSION, 'v1');
  assert.equal(UPSCALE_TOOL, 'upscaleimage');
  assert.equal(DEFAULT_SCALE, 2);
  assert.equal(MAX_INPUT_BYTES, 6 * 1024 * 1024);
});
test('frozen enums', () => {
  assert.ok(Object.isFrozen(SCALES) && Object.isFrozen(TIERS) && Object.isFrozen(TOOL_PAGES) && Object.isFrozen(ENDPOINTS));
  assert.deepEqual([...SCALES], [2, 4]);
  assert.deepEqual([...TIERS], ['standard', 'advanced']);
  assert.equal(TOOL_PAGES.upscaleimage, '/upscale-image');
  assert.equal(ENDPOINTS.gensp, '/b/gensp/{tool}');
});
test('default export aggregates', () => {
  assert.equal(typeof iloveimg.upscale, 'function');
  assert.equal(typeof iloveimg.getSp, 'function');
  assert.equal(iloveimg.BASE_URL, BASE_URL);
  assert.equal(iloveimg.IloveimgError, IloveimgError);
});
test('named exports include key API', () => {
  const named = Object.keys(moduleExports).filter((k) => k !== 'default');
  for (const key of ['upscale', 'getSp', 'upload', 'getToolPage', 'parseConfig', 'IloveimgError']) {
    assert.ok(named.includes(key), `missing export: ${key}`);
  }
});

section('module hygiene');
test('module source has zero comments', () => {
  const src = readFileSync(new URL('./iloveimg.mjs', import.meta.url), 'utf8');
  assert.ok(!/\/\*/.test(src), 'block comment found');
  assert.ok(!/(^|[^:/])\/\//.test(src), 'line comment found');
});
test('verifier source has zero comments', () => {
  const src = readFileSync(new URL('./iloveimg.check.mjs', import.meta.url), 'utf8');
  assert.ok(!/\/\*/.test(src), 'block comment found');
  assert.ok(!/^\/\//m.test(src), 'line comment found');
});
test('no double blank lines', () => {
  const src = readFileSync(new URL('./iloveimg.mjs', import.meta.url), 'utf8');
  assert.ok(!/\n\n\n/.test(src), 'double blank line found');
});
test('module is a pure library (no CLI runner)', () => {
  const src = readFileSync(new URL('./iloveimg.mjs', import.meta.url), 'utf8');
  assert.ok(!/process\.argv/.test(src), 'process.argv found');
  assert.ok(!/console\./.test(src), 'console usage found');
  assert.ok(!/import\.meta/.test(src), 'auto-run guard found');
});

section('config parsing');
test('parseConfig extracts config + taskId', () => {
  const c = parseConfig(FIX_HTML);
  assert.equal(c.token, 'tok999');
  assert.equal(c.taskId, 'fixtask456');
  assert.deepEqual(c.servers, ['api9g', 'api1g']);
  assert.equal(c.site, 'iloveimg');
});
test('parseConfig errors map to no_config', () => {
  assert.throws(() => parseConfig('<html></html>'), (e) => e instanceof IloveimgError && e.code === 'no_config');
  assert.throws(() => parseConfig('ilovepdfConfig = {oops'), (e) => e.code === 'no_config');
  assert.throws(() => parseConfig('ilovepdfConfig = {bad json}'), (e) => e.code === 'no_config');
});
test('getToolPage fetches, parses, caches', async () => {
  reset();
  queue.push({ ok: true, status: 200, headers: new Headers(), text: async () => FIX_HTML });
  const p1 = await getToolPage('upscaleimage');
  const p2 = await getToolPage('upscaleimage');
  restore();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://www.iloveimg.com/upscale-image');
  assert.equal(p1.config.token, 'tok999');
  assert.equal(p2, p1);
  clearPageCache();
});
test('getToolPage rejects unknown tool', async () => {
  await assert.rejects(getToolPage('nosuchtool'), (e) => e instanceof IloveimgError && e.code === 'unknown_tool');
});

section('worker selection');
test('workerUrl builds https worker host', () => {
  assert.equal(workerUrl('api1g'), 'https://api1g.iloveimg.com');
  assert.equal(workerUrl('api2g', 'ilovepdf'), 'https://api2g.ilovepdf.com');
  assert.throws(() => workerUrl(''), TypeError);
});
test('pickWorker dedupes + respects exclusion', () => {
  const w = pickWorker(['api1g', 'api1g', 'api2g'], 'iloveimg', ['api1g']);
  assert.equal(w.url, 'https://api2g.iloveimg.com');
  assert.throws(() => pickWorker([], 'iloveimg'), (e) => e.code === 'no_servers');
  assert.throws(() => pickWorker(['api1g'], 'iloveimg', ['api1g']), (e) => e.code === 'no_servers');
});

section('image sniffing');
test('sniffImage detects png/jpeg/webp/gif/unknown', () => {
  const png = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 32, 0, 0, 0, 24]).forEach((b, i) => { png[i] = b; });
  const p = sniffImage(png);
  assert.equal(p.mime, 'image/png');
  assert.equal(p.ext, 'png');
  assert.equal(p.width, 32);
  assert.equal(p.height, 24);
  const j = sniffImage(JPEG_FIX);
  assert.equal(j.mime, 'image/jpeg');
  assert.equal(j.ext, 'jpg');
  assert.equal(j.width, 96);
  assert.equal(j.height, 300);
  const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(4)]);
  assert.equal(sniffImage(webp).mime, 'image/webp');
  const gif = Buffer.concat([Buffer.from('GIF89a'), Buffer.from([10, 0, 20, 0]), Buffer.alloc(4)]);
  const g = sniffImage(gif);
  assert.equal(g.mime, 'image/gif');
  assert.equal(g.width, 10);
  assert.equal(g.height, 20);
  assert.equal(sniffImage(Buffer.from('not an image at all!!')).mime, 'application/octet-stream');
});

section('fixture integrity');
test('embedded fixture is a valid 48x36 JPEG', () => {
  assert.equal(FXJ_BYTES.length, 1053);
  assert.equal(FXJ_BYTES[0], 0xff);
  assert.equal(FXJ_BYTES[1], 0xd8);
  const s = sniffImage(FXJ_BYTES);
  assert.equal(s.mime, 'image/jpeg');
  assert.equal(s.width, 48);
  assert.equal(s.height, 36);
});

section('input validation');
test('upscale validates before any fetch', async () => {
  reset();
  await assert.rejects(upscale(FXJ_BYTES, { config: FIX_CONFIG, scale: 3 }), RangeError);
  await assert.rejects(upscale(FXJ_BYTES, { config: FIX_CONFIG, tier: 'turbo' }), TypeError);
  await assert.rejects(upscale(Buffer.alloc(0), { config: FIX_CONFIG }), RangeError);
  await assert.rejects(upscale(Buffer.alloc(MAX_INPUT_BYTES + 1), { config: FIX_CONFIG }), RangeError);
  await assert.rejects(upscale(12345, { config: FIX_CONFIG }), TypeError);
  restore();
  assert.equal(calls.length, 0);
});
test('scale 4 and string scale accepted', async () => {
  reset();
  queue.push(reply({ payload: 'SP' }));
  queue.push(reply({ server_filename: 'sf.jpg' }));
  queue.push(replyBinary(JPEG_FIX));
  const r = await upscale(FXJ_BYTES, { config: FIX_CONFIG, scale: '4', tier: 'ADVANCED' });
  restore();
  assert.equal(r.scale, 4);
  assert.equal(r.tier, 'advanced');
  assert.equal(calls[0].url.includes('ai_tier=advanced'), true);
});
test('input accepts file path and Uint8Array', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'iloveimg-'));
  const p = join(dir, 'fx.jpg');
  writeFileSync(p, FXJ_BYTES);
  try {
    reset();
    queue.push(reply({ payload: 'SP' }));
    queue.push(reply({ server_filename: 'sf.jpg' }));
    queue.push(replyBinary(JPEG_FIX));
    const r = await upscale(p, { config: FIX_CONFIG });
    restore();
    assert.equal(calls[1].body.get('name'), 'image.jpg');
    assert.ok(r.buffer.length > 0);
    reset();
    queue.push(reply({ payload: 'SP' }));
    queue.push(reply({ server_filename: 'sf.jpg' }));
    queue.push(replyBinary(JPEG_FIX));
    const r2 = await upscale(new Uint8Array(FXJ_BYTES), { config: FIX_CONFIG });
    restore();
    assert.equal(r2.serverFilename, 'sf.jpg');
  } finally {
    restore();
    rmSync(dir, { recursive: true, force: true });
  }
});

section('mocked flows');
test('upscale runs gensp → upload → upscale', async () => {
  reset();
  queue.push(reply({ payload: 'SPFIX', exp: 1798802107, remaining: 1 }));
  queue.push(reply({ server_filename: 'sf.jpg' }));
  queue.push(replyBinary(JPEG_FIX));
  const r = await upscale(FXJ_BYTES, { config: FIX_CONFIG, scale: 2 });
  restore();
  assert.equal(calls.length, 3);
  assert.ok(calls[0].url.startsWith('https://www.iloveimg.com/b/gensp/upscaleimage?ts='));
  assert.ok(calls[0].url.includes('preview=1'));
  assert.equal(calls[0].headers.Accept, 'application/json');
  assert.equal(calls[1].method, 'POST');
  assert.ok(calls[1].url.endsWith('/v1/upload'));
  assert.equal(calls[1].headers.Authorization, 'Bearer tok123');
  assert.ok(calls[1].body instanceof FormData);
  assert.equal(calls[1].body.get('task'), 'task123');
  assert.equal(calls[1].body.get('preview'), '1');
  assert.equal(calls[1].body.get('file').name, 'image.jpg');
  assert.ok(calls[2].url.endsWith('/v1/upscale'));
  assert.equal(calls[2].body.get('server_filename'), 'sf.jpg');
  assert.equal(calls[2].body.get('scale'), '2');
  assert.equal(calls[2].body.get('sp'), 'SPFIX');
  assert.equal(r.mime, 'image/jpeg');
  assert.equal(r.width, 96);
  assert.equal(r.height, 300);
  assert.equal(r.scale, 2);
  assert.equal(r.tier, 'standard');
  assert.equal(r.taskId, 'task123');
  assert.equal(r.serverFilename, 'sf.jpg');
  assert.ok(r.worker.startsWith('https://api'));
  assert.equal(r.buffer.length, JPEG_FIX.length);
});
test('upload surfaces server error message', async () => {
  reset();
  queue.push(reply({ error: { type: 'BadRequest', message: "Request can't be processed succesfully", code: 400, param: { task: 'Empty or incorrect Task' } } }, 400));
  const err = await upload(FXJ_BYTES, { config: FIX_CONFIG }).catch((e) => e);
  restore();
  assert.ok(err instanceof IloveimgError);
  assert.equal(err.status, 400);
  assert.match(err.message, /succesful/);
});
test('upload without config throws TypeError', async () => {
  await assert.rejects(upload(FXJ_BYTES, {}), TypeError);
});
test('gensp maps free-premium-exhausted to limit_exceeded', async () => {
  reset();
  queue.push(reply({ code: 'free-premium-exhausted' }, 403));
  const err = await getSp('upscaleimage').catch((e) => e);
  restore();
  assert.ok(err instanceof IloveimgError);
  assert.equal(err.status, 403);
  assert.equal(err.code, 'limit_exceeded');
});
test('gensp rejects invalid payload shape', async () => {
  reset();
  queue.push(reply({ nope: true }));
  const err = await getSp('upscaleimage').catch((e) => e);
  restore();
  assert.ok(err instanceof IloveimgError);
  assert.equal(err.code, 'bad_gensp');
});
test('upscale rotates worker on 5xx', async () => {
  reset();
  const two = { ...FIX_CONFIG, servers: ['api1g', 'api2g'] };
  queue.push(reply({ payload: 'SP1' }));
  queue.push(reply({ server_filename: 'sf1.jpg' }));
  queue.push(reply({ error: { message: 'boom' } }, 500));
  queue.push(reply({ payload: 'SP2' }));
  queue.push(reply({ server_filename: 'sf2.jpg' }));
  queue.push(replyBinary(JPEG_FIX));
  const r = await upscale(FXJ_BYTES, { config: two });
  restore();
  assert.equal(calls.length, 6);
  const w1 = new URL(calls[1].url).host;
  const w2 = new URL(calls[4].url).host;
  assert.notEqual(w1, w2);
  assert.equal(r.worker, `https://${w2}`);
});
test('upscale does not retry 4xx', async () => {
  reset();
  queue.push(reply({ payload: 'SP' }));
  queue.push(reply({ error: { message: 'bad sp' } }, 400));
  const err = await upscale(FXJ_BYTES, { config: FIX_CONFIG }).catch((e) => e);
  restore();
  assert.ok(err instanceof IloveimgError);
  assert.equal(err.status, 400);
  assert.equal(calls.length, 2);
});
test('upscale accepts pinned worker option', async () => {
  reset();
  queue.push(reply({ payload: 'SP' }));
  queue.push(reply({ server_filename: 'sf.jpg' }));
  queue.push(replyBinary(JPEG_FIX));
  const r = await upscale(FXJ_BYTES, { config: FIX_CONFIG, worker: 'https://api9g.iloveimg.com' });
  restore();
  assert.ok(calls[1].url.startsWith('https://api9g.iloveimg.com/'));
  assert.equal(r.worker, 'https://api9g.iloveimg.com');
});
test('pinned worker must belong to the site', async () => {
  reset();
  await assert.rejects(upscale(FXJ_BYTES, { config: FIX_CONFIG, worker: 'https://api1g.ilovepdf.com' }), (e) => e.code === 'bad_worker');
  restore();
  assert.equal(calls.length, 0);
});

if (process.argv.includes('--live')) {
  section('live (network)');
  test('live: tool page config', async () => {
    const { config } = await getToolPage('upscaleimage', { refresh: true });
    assert.ok(typeof config.token === 'string' && config.token.length > 50);
    assert.ok(typeof config.taskId === 'string' && config.taskId.length > 50);
    assert.ok(Array.isArray(config.servers) && config.servers.length > 0);
    assert.equal(config.site, 'iloveimg');
  });
  test('live: gensp returns payload', async () => {
    const sp = await getSp('upscaleimage');
    assert.ok(typeof sp.payload === 'string' && sp.payload.length > 100);
  });
  test('live: upscale 2x doubles dimensions', async () => {
    const r = await upscale(FXJ_BYTES, { scale: 2 });
    assert.ok(r.mime.startsWith('image/'));
    assert.equal(r.width, 96);
    assert.equal(r.height, 72);
    assert.ok(r.bytes > 0);
  });
}

let passed = 0;
let failed = 0;
for (const item of run) {
  if (item.type === 'header') {
    console.log(`# ${item.name}`);
    continue;
  }
  try {
    await item.fn();
    passed += 1;
    console.log(`  ok  ${item.name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL ${item.name}: ${err.message}`);
    process.exitCode = 1;
  }
}
restore();
console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;

