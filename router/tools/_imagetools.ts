// @ts-nocheck
/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Image Tools engine — katalog imagetools.to + operasi PNG murni (tanpa dependensi), dipakai router/tools/imagetools.ts
 */
import { deflateSync, inflateSync } from 'node:zlib';
const BASE = 'https://www.imagetools.to';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36';
const HEADERS = { 'user-agent': UA, accept: 'text/html,application/xhtml+xml' };
const CATEGORIES = { popular: 'Most popular', convert: 'Format converters', edit: 'Editing', layout: 'Transform & layout', effects: 'Effects', pdf: 'PDF & documents', social: 'Social media', bulk: 'Bulk processing', color: 'Colour', dev: 'Metadata & developer', generators: 'Generators' };
const MODELS = [
  { name: 'ISNet q8 segmentation', file: 'isnet-q8.onnx', tools: ['Remove Background', 'Background Changer', 'Product Photo Maker', 'Text Behind Image', 'Sticker Maker'] },
  { name: 'Real-ESRGAN x4', file: 'realesr-x4.onnx', tools: ['AI Image Upscaler'] },
  { name: 'MI-GAN inpainting', file: 'migan-512.onnx', tools: ['Object Remover'] }
];
const fail = (code, message) => { throw Object.assign(new Error(message), { code }); };
const clean = text => String(text || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const getText = async path => {
  const res = await fetch(`${BASE}${path}`, { headers: HEADERS, signal: AbortSignal.timeout(20000) });
  if (res.status === 404) fail(404, `Tool '${path.replace(/\//g, '')}' tidak ditemukan`);
  if (!res.ok) fail('IMAGETOOLS_HTTP', `GET ${path} gagal (HTTP ${res.status})`);
  return res.text();
};
let catalogCache = null, catalogAt = 0;
export const catalog = async () => {
  if (catalogCache && Date.now() - catalogAt < 6 * 3600e3) return catalogCache;
  const html = await getText('/');
  const tools = [];
  for (const section of html.matchAll(/<section[^>]*id="([a-z]+)"[^>]*>([\s\S]*?)(?=<section[^>]*id=|<\/main>)/g)) {
    const category = CATEGORIES[section[1]];
    if (!category) continue;
    for (const card of section[2].matchAll(/<a class="tc" href="\/([^"/]+)\/">([\s\S]*?)<\/a>/g)) {
      const name = clean(card[2].match(/class="tc-n">([\s\S]*?)<\/span>/)?.[1]).replace(/ New$/, '');
      const description = clean(card[2].match(/class="tc-d">([\s\S]*?)<\/span>/)?.[1]);
      tools.push({ slug: card[1], name, description, category, categoryId: section[1], url: `${BASE}/${card[1]}/`, isNew: /class="[^"]*new/i.test(card[2]) || />New</.test(card[2]) });
    }
  }
  const categories = Object.entries(CATEGORIES).map(([id, name]) => ({ id, name, count: tools.filter(tool => tool.categoryId === id).length }));
  catalogCache = { total: tools.length, categories, tools }; catalogAt = Date.now();
  return catalogCache;
};
export const tools = async category => {
  const data = await catalog();
  return category ? data.tools.filter(tool => tool.categoryId === category || tool.category.toLowerCase() === String(category).toLowerCase()) : data.tools;
};
export const searchTools = async query => {
  const needle = String(query || '').toLowerCase();
  return (await tools()).filter(tool => `${tool.name} ${tool.slug} ${tool.description} ${tool.category}`.toLowerCase().includes(needle));
};
export const toolInfo = async slug => {
  const cleanSlug = String(slug).replace(/^\/|\/$/g, '').replace(/[^a-z0-9-]/gi, '');
  const html = await getText(`/${cleanSlug}/`);
  const title = clean(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]);
  const description = clean(html.match(/<meta name="description" content="([^"]*)"/i)?.[1]);
  const known = (await tools()).find(tool => tool.slug === cleanSlug) || null;
  return { slug: cleanSlug, url: `${BASE}/${cleanSlug}/`, title, description, catalog: known, clientSide: !/FormData|WebSocket|\/api\//.test(html) };
};
export const models = async () => Promise.all(MODELS.map(async model => {
  const url = `${BASE}/models/${model.file}`;
  const res = await fetch(url, { method: 'HEAD', headers: HEADERS, signal: AbortSignal.timeout(15000) });
  return { ...model, url, status: res.status, bytes: Number(res.headers.get('content-length')) || null, contentType: res.headers.get('content-type') };
}));
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = buffer => { let crc = 0xffffffff; for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 255] ^ (crc >>> 8); return (crc ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
};
export const decodePng = input => {
  const buffer = Buffer.from(input);
  if (buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') fail('IMAGETOOLS_FORMAT', 'Input must be a PNG buffer');
  let offset = 8, width = 0, height = 0, bitDepth = 8, colorType = 6, palette = null, transparency = null;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset), type = buffer.toString('ascii', offset + 4, offset + 8), data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; if (data[12]) fail('IMAGETOOLS_FORMAT', 'Interlaced PNG is not supported'); }
    if (type === 'PLTE') palette = data;
    if (type === 'tRNS') transparency = data;
    if (type === 'IDAT') idat.push(data);
    offset += 12 + length;
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
  if (!channels || ![8, 16].includes(bitDepth)) fail('IMAGETOOLS_FORMAT', `Unsupported PNG colorType ${colorType} bitDepth ${bitDepth}`);
  const bytesPerPixel = channels * (bitDepth / 8), stride = width * bytesPerPixel;
  const raw = inflateSync(Buffer.concat(idat)), rows = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), out = rows.subarray(y * stride, (y + 1) * stride), prev = y ? rows.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) {
      const left = x >= bytesPerPixel ? out[x - bytesPerPixel] : 0, up = prev ? prev[x] : 0, upLeft = prev && x >= bytesPerPixel ? prev[x - bytesPerPixel] : 0;
      let predictor = 0;
      if (filter === 1) predictor = left;
      if (filter === 2) predictor = up;
      if (filter === 3) predictor = Math.floor((left + up) / 2);
      if (filter === 4) { const p = left + up - upLeft, pa = Math.abs(p - left), pb = Math.abs(p - up), pc = Math.abs(p - upLeft); predictor = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft; }
      out[x] = (row[x] + predictor) & 255;
    }
  }
  const pixels = new Uint8ClampedArray(width * height * 4), step = bitDepth / 8;
  for (let i = 0; i < width * height; i++) {
    const src = i * bytesPerPixel, dst = i * 4;
    if (colorType === 0) { pixels[dst] = pixels[dst + 1] = pixels[dst + 2] = rows[src]; pixels[dst + 3] = 255; }
    if (colorType === 2) { pixels[dst] = rows[src]; pixels[dst + 1] = rows[src + step]; pixels[dst + 2] = rows[src + step * 2]; pixels[dst + 3] = 255; }
    if (colorType === 3) { const index = rows[src]; pixels[dst] = palette[index * 3]; pixels[dst + 1] = palette[index * 3 + 1]; pixels[dst + 2] = palette[index * 3 + 2]; pixels[dst + 3] = transparency?.[index] ?? 255; }
    if (colorType === 4) { pixels[dst] = pixels[dst + 1] = pixels[dst + 2] = rows[src]; pixels[dst + 3] = rows[src + step]; }
    if (colorType === 6) { pixels[dst] = rows[src]; pixels[dst + 1] = rows[src + step]; pixels[dst + 2] = rows[src + step * 2]; pixels[dst + 3] = rows[src + step * 3]; }
  }
  return { width, height, pixels };
};
export const encodePng = ({ width, height, pixels }) => {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) Buffer.from(pixels.buffer, pixels.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
};
const transform = (input, fn) => { const image = decodePng(input); fn(image.pixels, image.width, image.height); return encodePng(image); };
export const grayscale = input => transform(input, pixels => { for (let i = 0; i < pixels.length; i += 4) { const value = Math.round(0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]); pixels[i] = pixels[i + 1] = pixels[i + 2] = value; } });
export const invert = input => transform(input, pixels => { for (let i = 0; i < pixels.length; i += 4) { pixels[i] = 255 - pixels[i]; pixels[i + 1] = 255 - pixels[i + 1]; pixels[i + 2] = 255 - pixels[i + 2]; } });
export const sepia = input => transform(input, pixels => { for (let i = 0; i < pixels.length; i += 4) { const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2]; pixels[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189); pixels[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168); pixels[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131); } });
export const adjust = (input, { brightness = 0, contrast = 0, saturation = 0 } = {}) => transform(input, pixels => {
  const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
  for (let i = 0; i < pixels.length; i += 4) {
    let r = factor * (pixels[i] + brightness - 128) + 128, g = factor * (pixels[i + 1] + brightness - 128) + 128, b = factor * (pixels[i + 2] + brightness - 128) + 128;
    const gray = 0.299 * r + 0.587 * g + 0.114 * b, amount = 1 + saturation / 100;
    pixels[i] = gray + (r - gray) * amount; pixels[i + 1] = gray + (g - gray) * amount; pixels[i + 2] = gray + (b - gray) * amount;
  }
});
export const threshold = (input, level = 128) => transform(input, pixels => { for (let i = 0; i < pixels.length; i += 4) { const value = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2] >= level ? 255 : 0; pixels[i] = pixels[i + 1] = pixels[i + 2] = value; } });
export const resize = (input, width, height) => {
  const source = decodePng(input), targetHeight = height || Math.round(source.height * width / source.width), pixels = new Uint8ClampedArray(width * targetHeight * 4);
  for (let y = 0; y < targetHeight; y++) for (let x = 0; x < width; x++) {
    const src = (Math.floor(y * source.height / targetHeight) * source.width + Math.floor(x * source.width / width)) * 4, dst = (y * width + x) * 4;
    pixels.set(source.pixels.subarray(src, src + 4), dst);
  }
  return encodePng({ width, height: targetHeight, pixels });
};
export const crop = (input, { x = 0, y = 0, width, height } = {}) => {
  const source = decodePng(input), cropWidth = width || source.width - x, cropHeight = height || source.height - y, pixels = new Uint8ClampedArray(cropWidth * cropHeight * 4);
  for (let row = 0; row < cropHeight; row++) pixels.set(source.pixels.subarray(((y + row) * source.width + x) * 4, ((y + row) * source.width + x + cropWidth) * 4), row * cropWidth * 4);
  return encodePng({ width: cropWidth, height: cropHeight, pixels });
};
export const flip = (input, horizontal = true) => {
  const source = decodePng(input), pixels = new Uint8ClampedArray(source.pixels.length);
  for (let y = 0; y < source.height; y++) for (let x = 0; x < source.width; x++) {
    const src = (y * source.width + x) * 4, dst = ((horizontal ? y : source.height - 1 - y) * source.width + (horizontal ? source.width - 1 - x : x)) * 4;
    pixels.set(source.pixels.subarray(src, src + 4), dst);
  }
  return encodePng({ ...source, pixels });
};
export const rotate90 = (input, clockwise = true) => {
  const source = decodePng(input), width = source.height, height = source.width, pixels = new Uint8ClampedArray(source.pixels.length);
  for (let y = 0; y < source.height; y++) for (let x = 0; x < source.width; x++) {
    const src = (y * source.width + x) * 4, dst = (clockwise ? x * width + (width - 1 - y) : (height - 1 - x) * width + y) * 4;
    pixels.set(source.pixels.subarray(src, src + 4), dst);
  }
  return encodePng({ width, height, pixels });
};
export const blur = (input, radius = 2) => {
  const source = decodePng(input), pixels = new Uint8ClampedArray(source.pixels.length);
  for (let y = 0; y < source.height; y++) for (let x = 0; x < source.width; x++) {
    let r = 0, g = 0, b = 0, a = 0, count = 0;
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
      const sx = x + dx, sy = y + dy;
      if (sx < 0 || sy < 0 || sx >= source.width || sy >= source.height) continue;
      const src = (sy * source.width + sx) * 4; r += source.pixels[src]; g += source.pixels[src + 1]; b += source.pixels[src + 2]; a += source.pixels[src + 3]; count++;
    }
    const dst = (y * source.width + x) * 4; pixels[dst] = r / count; pixels[dst + 1] = g / count; pixels[dst + 2] = b / count; pixels[dst + 3] = a / count;
  }
  return encodePng({ ...source, pixels });
};
export const addBorder = (input, size = 10, color = [0, 0, 0, 255]) => {
  const source = decodePng(input), width = source.width + size * 2, height = source.height + size * 2, pixels = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) pixels.set(color, i * 4);
  for (let y = 0; y < source.height; y++) pixels.set(source.pixels.subarray(y * source.width * 4, (y + 1) * source.width * 4), ((y + size) * width + size) * 4);
  return encodePng({ width, height, pixels });
};
export const circleCrop = input => transform(input, (pixels, width, height) => {
  const cx = width / 2, cy = height / 2, radius = Math.min(width, height) / 2;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if ((x - cx) ** 2 + (y - cy) ** 2 > radius ** 2) pixels[(y * width + x) * 4 + 3] = 0;
});
export const pixelate = (input, size = 8) => {
  const source = decodePng(input), small = decodePng(resize(input, Math.max(1, Math.round(source.width / size)), Math.max(1, Math.round(source.height / size))));
  return resize(encodePng(small), source.width, source.height);
};
export const compressPng = input => encodePng(decodePng(input));
export const pngToBmp = input => {
  const { width, height, pixels } = decodePng(input), rowSize = Math.ceil(width * 3 / 4) * 4, dataSize = rowSize * height, buffer = Buffer.alloc(54 + dataSize);
  buffer.write('BM'); buffer.writeUInt32LE(buffer.length, 2); buffer.writeUInt32LE(54, 10); buffer.writeUInt32LE(40, 14);
  buffer.writeInt32LE(width, 18); buffer.writeInt32LE(-height, 22); buffer.writeUInt16LE(1, 26); buffer.writeUInt16LE(24, 28); buffer.writeUInt32LE(dataSize, 34);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const src = (y * width + x) * 4, dst = 54 + y * rowSize + x * 3; buffer[dst] = pixels[src + 2]; buffer[dst + 1] = pixels[src + 1]; buffer[dst + 2] = pixels[src]; }
  return buffer;
};
export const pngToPpm = input => { const { width, height, pixels } = decodePng(input), body = Buffer.alloc(width * height * 3); for (let i = 0; i < width * height; i++) { body[i * 3] = pixels[i * 4]; body[i * 3 + 1] = pixels[i * 4 + 1]; body[i * 3 + 2] = pixels[i * 4 + 2]; } return Buffer.concat([Buffer.from(`P6\n${width} ${height}\n255\n`), body]); };
export const averageColor = input => { const { pixels } = decodePng(input); let r = 0, g = 0, b = 0; for (let i = 0; i < pixels.length; i += 4) { r += pixels[i]; g += pixels[i + 1]; b += pixels[i + 2]; } const count = pixels.length / 4; return rgbToHex(Math.round(r / count), Math.round(g / count), Math.round(b / count)); };
export const palette = (input, limit = 8) => {
  const { pixels } = decodePng(input), counts = new Map();
  for (let i = 0; i < pixels.length; i += 4) { const key = rgbToHex(pixels[i] & 248, pixels[i + 1] & 248, pixels[i + 2] & 248); counts.set(key, (counts.get(key) || 0) + 1); }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([hex, count]) => ({ hex, count, percent: Number((count / (pixels.length / 4) * 100).toFixed(2)) }));
};
export const histogram = input => { const { pixels } = decodePng(input), bins = Array(256).fill(0); for (let i = 0; i < pixels.length; i += 4) bins[Math.round(0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2])]++; return bins; };
export const asciiArt = (input, width = 40) => {
  const source = decodePng(input), height = Math.max(1, Math.round(width * source.height / source.width / 2)), small = decodePng(resize(input, width, height)), chars = ' .:-=+*#%@', lines = [];
  for (let y = 0; y < height; y++) { let line = ''; for (let x = 0; x < width; x++) { const i = (y * width + x) * 4, value = 0.299 * small.pixels[i] + 0.587 * small.pixels[i + 1] + 0.114 * small.pixels[i + 2]; line += chars[Math.min(9, Math.floor(value / 25.6))]; } lines.push(line); }
  return lines.join('\n');
};
export const imageToBase64 = (input, mime = 'image/png') => `data:${mime};base64,${Buffer.from(input).toString('base64')}`;
export const hexToRgb = hex => { const value = String(hex).replace('#', ''); return { r: parseInt(value.slice(0, 2), 16), g: parseInt(value.slice(2, 4), 16), b: parseInt(value.slice(4, 6), 16) }; };
export const rgbToHex = (r, g, b) => `#${[r, g, b].map(value => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0')).join('')}`;
export const contrastRatio = (first, second) => {
  const luminance = hex => { const { r, g, b } = hexToRgb(hex); return [r, g, b].map(value => { const channel = value / 255; return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4; }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0); };
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return Number(((light + 0.05) / (dark + 0.05)).toFixed(2));
};
export const gradientSvg = ({ width = 800, height = 600, from = '#6366f1', to = '#ec4899' } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${clean(from)}"/><stop offset="1" stop-color="${clean(to)}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`;
export const placeholderSvg = ({ width = 600, height = 400, text = `${width}×${height}` } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#e5e7eb"/><text x="50%" y="50%" font-family="sans-serif" font-size="32" fill="#6b7280" text-anchor="middle" dominant-baseline="middle">${clean(text)}</text></svg>`;
