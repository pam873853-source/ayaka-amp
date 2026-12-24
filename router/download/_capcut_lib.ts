// @ts-nocheck
/*
 * Ayaka Motion Rest Api | ayakasync-am.my.id
 * ©Ayaka
 * Library CapCut (template, pencarian, download tanpa watermark, kreator) — tanpa login
 * Creator: AyakaSync (t.me/AyakaSync)
 * Saluran: https://whatsapp.com/channel/0029VbEbK4dHgZWWJmXFP52o
 * Dipindah dari gist.github.com/ayashiiiyo/0285b2efa3e3a74fa5ffc2c2b9e47723 (capcut.mjs),
 * hanya fitur anonim (register / login / render cloud tidak disertakan).
 */
import { createHash, createHmac, randomUUID } from 'node:crypto';

const APP = 'CapCut';
const PACKAGE_NAME = 'com.lemon.lvoverseas';
const APP_VERSION = '20.7.0';
const VERSION_CODE = 20701600;
const WEB_APP_ID = 348188;
const MOBILE_AID = 3006;
const WEB = 'https://www.capcut.com';
const EDIT_API = 'https://edit-api-sg.capcut.com';
const EDIT_API_US = 'https://web-edit-us-ttp2.us.capcut.com';
const FEED_API = 'https://feed-api.capcutapi.com';
const DEVICE_REGISTER = 'https://log-va.tiktokv.com/service/2/device_register/';
const PASSPORT_MOBILE = 'https://tt-passport16-normal-sg.capcutapi.com';
const PASSPORT_MOBILE_US = 'https://passport16-normal-us-ttp.capcutapi.us';
const PASSPORT_WEB_QUERY = `aid=${WEB_APP_ID}&account_sdk_source=web&sdk_version=2.1.10-tiktok`;
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 AyakaSync/1.0';

const NOT_LIVE_REASONS = {
  renderTemplate: 'cloud render with one replaced own-photo slot is only live for free templates ' +
    '(biz_vip_pay 0) with a caller-supplied SG-stack session; this template is Pro/premium or its premium ' +
    'status is unknown, so nothing was uploaded, no draft was saved and no render task was submitted',
  saveDraft: 'saving a draft with one replaced own-photo slot is only live for free templates ' +
    '(biz_vip_pay 0) with a caller-supplied SG-stack session; this template is Pro/premium or its premium ' +
    'status is unknown, so no assets were synced and no draft was saved',
  downloadTemplateNoWatermark: 'the clean origin video and editable template package are only served anonymously ' +
    'for free templates (biz_vip_pay 0); this template is Pro/premium or its premium status is unknown, so the ' +
    'no-watermark download is not live for it and no origin file was fetched',
  templatePackage: 'the editable template package and draft are only served anonymously for free templates ' +
    '(biz_vip_pay 0); this template is Pro/premium or its premium status is unknown, so the package is not ' +
    'live for it and no package file was fetched',
  searchCreatorByUsername: 'username search answers anonymously with an empty user list on both the web and app ' +
    'planes and the profile slug route only accepts the opaque public_id, so creators are reachable by ' +
    'public_id or numeric uid only'
};

const fail = (code, message, extra = {}) => { throw Object.assign(new Error(message), { code, ...extra }); };
const notLive = feature => fail('CAPCUT_NOT_LIVE', `${APP} ${feature} is not live: ${NOT_LIVE_REASONS[feature]}`, { feature });
const prune = value => Array.isArray(value) ? value.map(prune) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value)
  .map(([key, item]) => [key, prune(item)]).filter(([, item]) => item !== undefined && item !== null && item !== '' &&
  !(Array.isArray(item) && !item.length))) : value;
const int = value => Number.isFinite(Number(value)) && value !== '' && value !== null && value !== undefined ? Number(value) : undefined;
const positiveInt = value => { const parsed = int(value); return parsed > 0 ? parsed : undefined; };
const iso = epoch => Number(epoch) > 0 ? new Date(Number(epoch) * 1000).toISOString() : undefined;
const clamp = (value, fallback, min, max) => Math.min(max, Math.max(min, Math.trunc(Number(value)) || fallback));
const cleanText = value => typeof value === 'string' ? value.trim() || undefined : undefined;
const detailUrl = id => `${WEB}/template-detail/${id}`;
const requireTemplateId = value => { const id = String(value ?? '').trim(); if (!/^\d{10,}$/.test(id)) fail('CAPCUT_INVALID_INPUT', 'template id must be a numeric CapCut template id'); return id; };
const parseBigIds = text => JSON.parse(text.replace(/"(id|uid|web_uid|template_id|music_id|vid|pageID|pageId|package_id|task_id|asset_id|entry_id|file_id)":(\d{15,})/g, '"$1":"$2"'));

async function request(url, options = {}) {
  let response;
  try {
    response = await fetch(url, { ...options, headers: { 'user-agent': UA, ...(options.headers || {}) }, signal: AbortSignal.timeout(30000) });
  } catch (error) {
    fail('CAPCUT_NETWORK_ERROR', `Request failed for ${new URL(url).hostname}: ${error.message}`);
  }
  if (response.status === 429) fail('CAPCUT_RATE_LIMITED', `${new URL(url).hostname} returned HTTP 429; stop and back off before retrying`);
  return response;
}

async function getText(url) {
  const response = await request(url, { headers: { accept: 'text/html' } });
  const text = await response.text();
  if (response.status === 404) fail('CAPCUT_NOT_FOUND', `${new URL(url).pathname} returned HTTP 404`);
  if (!response.ok) fail('CAPCUT_API_ERROR', `${new URL(url).hostname} returned HTTP ${response.status}`);
  return text;
}

async function postJson(url, body, headers = {}) {
  const response = await request(url, { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  const text = await response.text();
  if (!response.ok) fail('CAPCUT_API_ERROR', `${new URL(url).hostname} returned HTTP ${response.status}: ${text.slice(0, 120)}`);
  try { return parseBigIds(text); } catch { fail('CAPCUT_PARSE_ERROR', `${new URL(url).hostname} returned non-JSON`); }
}

function routerData(html) {
  const match = html.match(/id="__MODERN_ROUTER_DATA__"[^>]*>(\{[\s\S]*?\})<\/script>/);
  if (!match) fail('CAPCUT_PARSE_ERROR', 'CapCut SSR page carried no __MODERN_ROUTER_DATA__ block');
  try { return JSON.parse(match[1]); } catch { fail('CAPCUT_PARSE_ERROR', 'CapCut SSR router data was not valid JSON'); }
}

const findKey = (value, key) => {
  if (!value || typeof value !== 'object') return undefined;
  if (value[key] !== undefined && value[key] !== null) return value[key];
  for (const item of Object.values(value)) { const found = findKey(item, key); if (found !== undefined) return found; }
  return undefined;
};

function templateItem(item) {
  const structured = item.structuredData || item.structured_data || {};
  const creator = structured.creator || {};
  const id = String(item.templateId || item.template_id || item.id || '');
  return prune({
    id: id || undefined,
    title: cleanText(item.title),
    description: cleanText(item.titleDesc || item.title_desc || item.desc),
    url: id ? detailUrl(id) : undefined,
    useCount: int(item.useCount ?? item.use_count ?? item.usageAmount ?? item.usage_amount),
    likeCount: int(item.likeCount ?? item.like_count ?? item.likeAmount),
    commentCount: int(item.commentCount ?? item.comment_count ?? item.commentAmount),
    playCount: int(item.playAmount ?? item.play_amount),
    durationMs: positiveInt(item.templateDuration ?? item.template_duration ?? item.duration),
    slotCount: positiveInt(structured.clipsCount ?? item.segmentAmount ?? item.fragment_count),
    aspectRatio: cleanText(structured.aspectRatio || item.videoRatio || item.video_ratio),
    coverWidth: positiveInt(item.coverWidth ?? item.cover_width),
    coverHeight: positiveInt(item.coverHeight ?? item.cover_height),
    coverUrl: cleanText(item.coverUrl || item.cover_url),
    previewUrl: cleanText(item.videoUrl || item.video_url),
    previewWatermark: 'CapCut logo burned into the public preview video',
    uploadedAt: iso(structured.uploadDate || item.createTime || item.create_time),
    creatorName: cleanText(creator.name || item.author?.name)
  });
}

function kepItem(item, keyword) {
  const mapped = templateItem(item);
  const tokens = String(keyword || '').toLowerCase().split(/[^a-z0-9]+/).filter(token => token.length > 2);
  const haystack = `${mapped.title || ''} ${mapped.description || ''}`.toLowerCase();
  return prune({ ...mapped, keywordMatched: tokens.length ? tokens.some(token => haystack.includes(token)) : undefined });
}

function relevance(templates) {
  const keywordMatchedCount = templates.filter(item => item.keywordMatched).length;
  const relevanceNote = !templates.length ? undefined : keywordMatchedCount === 0
    ? 'no returned title or hashtag matched the keyword; CapCut falls back to a trending list for unknown keywords, so treat this as trending, not search results'
    : keywordMatchedCount * 2 < templates.length
      ? `only ${keywordMatchedCount} of ${templates.length} returned titles or hashtags matched the keyword; CapCut search is semantic/trending-mixed, not strict keyword search, so check keywordMatched per item`
      : undefined;
  return prune({ keywordMatchedCount, relevanceNote });
}

export async function categories() {
  const data = routerData(await getText(`${WEB}/template`));
  const shelves = findKey(data, 'videoTemplateLists') || [];
  return prune({
    source: `${WEB}/template`,
    categories: shelves.map(shelf => prune({ id: shelf.tagId, name: cleanText(shelf.tagName), url: shelf.href || `${WEB}/template/${shelf.tagId}` }))
  });
}

export async function categoryTemplates(tag, options = {}) {
  const slug = String(tag || '').trim().replace(/^\/+|\/+$/g, '');
  if (!/^[a-z0-9][a-z0-9/-]*$/i.test(slug)) fail('CAPCUT_INVALID_INPUT', 'category tag must be a CapCut template tag slug such as anniversary');
  const page = clamp(options.page, 1, 1, 1000);
  const data = routerData(await getText(`${WEB}/template/${slug}${page > 1 ? `?page=${page}` : ''}`));
  const resolved = findKey(data, 'videoTemplateListResolved');
  const list = resolved?.data?.videoTemplates || [];
  const childPages = findKey(data, 'childPages') || [];
  return prune({
    category: slug,
    page,
    hasMore: resolved?.data?.hasMore,
    childCategories: childPages.map(child => prune({ name: cleanText(child.keyword), url: child.canonicalPath ? `${WEB}${child.canonicalPath}` : undefined })),
    templates: list.map(item => templateItem(item))
  });
}

export async function home() {
  const [shelves, trending] = await Promise.all([categories(), categoryTemplates('editors-pick')]);
  return prune({ source: `${WEB}/template`, categories: shelves.categories, trending: trending.templates, trendingHasMore: trending.hasMore });
}

async function kepPost(path, body) {
  const data = await postJson(`${WEB}${path}?app_id=${WEB_APP_ID}`, body);
  if (data.status !== undefined && Number(data.status) !== 1000) fail('CAPCUT_API_ERROR', `CapCut KEP ${path} returned status ${data.status}`);
  return data.data || {};
}

export async function relatedTemplates(templateId) {
  const id = requireTemplateId(templateId);
  const data = await kepPost('/kep/api/getTemplateRelatedKep', { templateId: id });
  return prune({
    templateId: id,
    relatedKeywordPages: (data.pageInfoList || []).map(page => prune({
      pageId: String(page.pageID || page.pageId || '') || undefined,
      keyword: cleanText(page.keyword),
      url: page.canonicalPath ? `${WEB}${page.canonicalPath}` : undefined
    }))
  });
}

export async function searchTemplates(keyword, options = {}) {
  const query = cleanText(keyword);
  if (!query) fail('CAPCUT_INVALID_INPUT', 'keyword is required');
  const regionCode = cleanText(options.regionCode) || 'US';
  const language = cleanText(options.language) || 'en';
  const cursor = String(options.cursor ?? '0');
  let pageId = cleanText(options.pageId);
  if (!pageId) {
    const seed = await kepPost('/kep/api/getSimilarTemplates', { keyword: query, tabs: ['video'], size: 1, regionCode, language });
    const seedId = seed.videoTemplateList?.videoTemplates?.[0]?.templateId;
    if (seedId) pageId = (await relatedTemplates(seedId)).relatedKeywordPages?.[0]?.pageId;
  }
  if (!pageId) fail('CAPCUT_API_ERROR', 'CapCut KEP search could not harvest a valid pageID for this keyword');
  const data = await kepPost('/kep/api/getKepTemplateList', {
    appID: WEB_APP_ID, pageID: pageId, regionCode, language, locale: cleanText(options.locale) || 'en-US',
    keyword: query, reqSource: 1, selectedConditions: [], cursor, normalizedKeyword: query.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  });
  const templates = (data.videoTemplates || []).map(item => kepItem(item, query));
  return prune({
    keyword: query,
    pageId,
    cursor,
    nextCursor: data.nextCursor !== undefined ? String(data.nextCursor) : undefined,
    hasMore: data.hasMore,
    ...relevance(templates),
    recommendPages: (data.recommendPages || []).map(page => prune({
      pageId: String(page.pageID || page.pageId || '') || undefined,
      keyword: cleanText(page.keyword),
      url: page.canonicalPath ? `${WEB}${page.canonicalPath}` : undefined
    })),
    templates
  });
}

export async function similarTemplates(keyword, options = {}) {
  const query = cleanText(keyword);
  if (!query) fail('CAPCUT_INVALID_INPUT', 'keyword is required');
  const data = await postJson(`${WEB}/template-detail/api/similar-templates?app_id=${WEB_APP_ID}`, {
    template_id: options.templateId ? requireTemplateId(options.templateId) : '',
    region_code: (cleanText(options.regionCode) || 'us').toLowerCase(),
    keyword: query, tabs: 'video', language: cleanText(options.language) || 'en',
    cursor: String(options.cursor ?? ''), size: clamp(options.size, 10, 1, 50)
  });
  const list = data.data?.video_template_list?.video_template_list || [];
  const templates = list.map(item => kepItem(item, query));
  return prune({
    keyword: query,
    hasMore: data.data?.video_template_list?.has_more,
    ...relevance(templates),
    templates
  });
}

async function resolveTemplateId(input) {
  const value = String(input ?? '').trim();
  if (/^\d{10,}$/.test(value)) return value;
  const inUrl = value.match(/template-detail\/(?:[^/?#]+\/)?(\d{10,})/) || value.match(/[?&]template_id=(\d{10,})/);
  if (inUrl) return inUrl[1];
  if (/^https:\/\/(www\.)?capcut\.com\/(tv2|t)\//.test(value)) {
    const response = await request(value, { redirect: 'manual', headers: { accept: 'text/html' } });
    const location = response.headers.get('location') || '';
    const resolved = location.match(/template-detail\/(?:[^/?#]+\/)?(\d{10,})/) || location.match(/[?&]template_id=(\d{10,})/);
    if (resolved) return resolved[1];
    fail('CAPCUT_NOT_FOUND', 'CapCut share link did not resolve to a template id');
  }
  fail('CAPCUT_INVALID_INPUT', 'template id, template-detail URL, or capcut.com/tv2 share link is required');
}

export async function templateDetail(input) {
  const id = await resolveTemplateId(input);
  const data = routerData(await getText(detailUrl(id)));
  const detail = findKey(data, 'templateDetail');
  if (!detail || String(detail.templateId || '') !== id || !cleanText(detail.title)) {
    fail('CAPCUT_NOT_FOUND', `CapCut template ${id} was not found or is region-locked`);
  }
  const recommend = findKey(data, 'recommendList') || [];
  return prune({
    id,
    title: cleanText(detail.title),
    description: cleanText(detail.desc),
    url: detailUrl(id),
    deepLink: `capcut://template/detail?template_id=${id}`,
    useTemplateUrl: `${WEB}/login?redirect_url=${encodeURIComponent(`/editor-template?create_id=${id}&enter_from=main_btn`)}`,
    useCount: int(detail.usageAmount),
    likeCount: int(detail.likeAmount),
    playCount: int(detail.playAmount),
    commentCount: int(detail.commentAmount),
    slotCount: int(detail.segmentAmount),
    durationMs: int(detail.templateDuration),
    aspectRatio: cleanText(detail.videoRatio),
    videoWidth: int(detail.videoWidth),
    videoHeight: int(detail.videoHeight),
    coverUrl: cleanText(detail.coverUrl),
    previewUrl: cleanText(detail.videoUrl),
    previewWatermark: 'CapCut logo burned into the public preview video',
    capabilities: detail.capabilityName || [],
    language: cleanText(detail.ugcLang),
    createdAt: iso(detail.createTime),
    creator: prune({
      name: cleanText(detail.author?.name),
      avatarUrl: cleanText(detail.author?.avatarUrl),
      description: cleanText(detail.author?.description)
    }),
    relatedKeywordPages: (detail.kepInfos || []).map(page => prune({
      pageId: String(page.pageId || page.pageID || '') || undefined,
      keyword: cleanText(page.keyword),
      url: page.canonicalPath ? `${WEB}${page.canonicalPath}` : undefined
    })),
    recommended: recommend.map(item => templateItem(item))
  });
}

async function probeFile(url) {
  try {
    const response = await request(url, { headers: { range: 'bytes=0-0' } });
    const contentType = response.headers.get('content-type') || undefined;
    const range = response.headers.get('content-range') || '';
    const sizeBytes = int(range.split('/')[1]) || int(response.headers.get('content-length'));
    await response.arrayBuffer();
    return { contentType, sizeBytes };
  } catch { return {}; }
}

export async function previewDownload(input) {
  const detail = await templateDetail(input);
  if (!detail.previewUrl) fail('CAPCUT_NOT_FOUND', `CapCut template ${detail.id} served no public preview video`);
  const { contentType, sizeBytes } = await probeFile(detail.previewUrl);
  return prune({
    id: detail.id,
    title: detail.title,
    label: 'Template Preview Download (with CapCut watermark)',
    watermark: true,
    watermarkNote: 'moving CapCut logo is burned into the preview pixels; this is not a no-watermark download',
    previewUrl: detail.previewUrl,
    coverUrl: detail.coverUrl,
    format: 'mp4',
    contentType,
    sizeBytes,
    videoWidth: detail.videoWidth,
    videoHeight: detail.videoHeight,
    durationMs: detail.durationMs,
    slotCount: detail.slotCount,
    creatorName: detail.creator?.name,
    url: detail.url,
    deepLink: detail.deepLink,
    expiryNote: 'signed CDN URL expires; refetch previewDownload instead of storing the URL'
  });
}

function webSignHeaders(path) {
  const deviceTime = Math.floor(Date.now() / 1000);
  const sign = createHash('md5').update(`9e2c|${path.slice(-7)}|7|5.8.0|${deviceTime}||11ac`).digest('hex');
  return { loc: 'sg', lan: 'en', pf: '7', appvr: '5.8.0', tdid: '', 'sign-ver': '1', 'app-sdk-version': '48.0.0', 'device-time': String(deviceTime), sign };
}

async function signedPostRaw(host, path, body, headers = {}) {
  const data = await postJson(`${host}${path}`, body, { ...webSignHeaders(path), ...headers });
  if (String(data.ret) !== '0') fail('CAPCUT_API_ERROR', `CapCut ${path} returned ret ${data.ret}: ${data.errmsg || 'unknown error'}`);
  return data;
}

async function signedPost(host, path, body, headers = {}) {
  const data = await signedPostRaw(host, path, body, headers);
  return data.data || {};
}

const editPost = (path, body) => signedPost(EDIT_API, path, body);
const feedPost = (path, body) => signedPost(FEED_API, path, body);

async function ccWebTemplate(id) {
  let lastError;
  for (const host of [EDIT_API, EDIT_API_US]) {
    try {
      const data = await signedPost(host, '/lv/v1/cc_web/replicate/multi_get_templates', {
        biz_id: null, id: [id], enter_from: 'template_editor', sdk_version: '180.0.0', cc_web_version: 1
      });
      const item = (data.templates || []).find(entry => String(entry.id) === id);
      if (item) return item;
      lastError = new Error('empty template list');
    } catch (error) { lastError = error; }
  }
  fail('CAPCUT_NOT_FOUND', `CapCut template ${id} was not found on the cc_web plane (${lastError?.message || 'no response'})`);
}

function assertFreeTemplate(item, feature) {
  if (item?.biz_vip_pay !== 0 && item?.biz_vip_pay !== '0') {
    fail('CAPCUT_NOT_LIVE', `${APP} ${feature} is not live: ${NOT_LIVE_REASONS[feature]}`, { feature, bizVipPay: item?.biz_vip_pay });
  }
  return item;
}

async function freeTemplate(id, feature) {
  return assertFreeTemplate(await ccWebTemplate(id), feature);
}

function assertFeedFreeTemplate(item, feature) {
  if (!item || ('biz_vip_pay' in item && item.biz_vip_pay !== 0 && item.biz_vip_pay !== '0')) {
    fail('CAPCUT_NOT_LIVE', `${APP} ${feature} is not live: ${NOT_LIVE_REASONS[feature]}`, { feature, bizVipPay: item?.biz_vip_pay });
  }
  let needPurchase;
  try { needPurchase = JSON.parse(item.sign_info?.json_str || '').capcut_commerce_info?.need_purchase; } catch { needPurchase = undefined; }
  if (needPurchase !== false) {
    fail('CAPCUT_NOT_LIVE', `${APP} ${feature} is not live: ${NOT_LIVE_REASONS[feature]}`, { feature, bizVipPay: item.biz_vip_pay, needPurchase });
  }
  return item;
}

export async function downloadTemplateNoWatermark(input) {
  const id = await resolveTemplateId(input);
  const free = await freeTemplate(id, 'downloadTemplateNoWatermark');
  const data = await feedPost('/lv/v1/replicate/multi_get_templates', { id: [id] });
  const item = assertFeedFreeTemplate((data.templates || []).find(entry => String(entry.id) === id), 'downloadTemplateNoWatermark');
  await freeTemplate(id, 'downloadTemplateNoWatermark');
  const originUrl = cleanText(item.origin_video_info?.video_url);
  if (!originUrl) fail('CAPCUT_API_ERROR', `CapCut template ${id} is free but served no clean origin video anonymously`);
  const { contentType, sizeBytes } = await probeFile(originUrl);
  return prune({
    id,
    title: cleanText(item.title || free.title),
    label: 'Template Download No Watermark (free template only)',
    watermark: false,
    premium: false,
    bizVipPay: 0,
    originUrl,
    coverUrl: cleanText(item.cover_url || free.cover_url),
    format: 'mp4',
    contentType,
    sizeBytes,
    definition: cleanText(item.origin_video_info?.play_addr?.definition),
    bitrate: positiveInt(item.origin_video_info?.play_addr?.bitrate),
    coverWidth: positiveInt(item.cover_width),
    coverHeight: positiveInt(item.cover_height),
    durationMs: positiveInt(item.duration),
    slotCount: positiveInt(item.fragment_count),
    useCount: int(item.usage_amount),
    playCount: int(item.play_amount),
    creatorName: cleanText(item.author?.name),
    creatorUsername: cleanText(item.author?.unique_id),
    url: detailUrl(id),
    deepLink: `capcut://template/detail?template_id=${id}`,
    note: 'clean origin video of the template itself, served anonymously because the template is free; this is not a render with your replaced own-photo slot',
    expiryNote: 'signed CDN URL expires; refetch downloadTemplateNoWatermark instead of storing the URL'
  });
}

const draftStringInfo = value => typeof value === 'string' && value ? prune({
  length: value.length,
  entries: (() => { try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed.length : undefined; } catch { return undefined; } })()
}) : undefined;

export async function templatePackage(input, options = {}) {
  const id = await resolveTemplateId(input);
  const free = assertFreeTemplate(await freeTemplate(id, 'templatePackage'), 'templatePackage');
  const packageUrl = cleanText(free.template_url);
  if (!packageUrl) fail('CAPCUT_API_ERROR', `CapCut template ${id} is free but served no editable template package anonymously`);
  const { contentType, sizeBytes } = await probeFile(packageUrl);
  const draft = free.draft_parse_info || {};
  return prune({
    id,
    title: cleanText(free.title),
    label: 'Template Package (free template only)',
    premium: false,
    bizVipPay: 0,
    packageUrl,
    format: 'zip',
    contentType,
    sizeBytes,
    durationMs: positiveInt(free.duration),
    slotCount: positiveInt(free.fragment_count),
    useCount: int(free.usage_amount),
    playCount: int(free.play_amount),
    creatorName: cleanText(free.author?.name),
    creatorUsername: cleanText(free.author?.unique_id),
    url: detailUrl(id),
    draftInfo: prune({
      textSegmentCount: int(free.draft_seg_info?.text_seg_len),
      videoSegmentCount: int(free.draft_seg_info?.video_seg_len),
      fileInfo: draftStringInfo(draft.FileInfo),
      localDraftInfo: draftStringInfo(draft.LocalDraftInfo),
      totalDraft: prune({
        draft: draftStringInfo(draft.TotalDraft?.Draft),
        preload: draftStringInfo(draft.TotalDraft?.Preload),
        materialList: draftStringInfo(draft.TotalDraft?.MaterialList)
      })
    }),
    draft: options.includeDraft ? prune({
      fileInfo: cleanText(draft.FileInfo),
      localDraftInfo: cleanText(draft.LocalDraftInfo),
      totalDraft: prune({
        draft: cleanText(draft.TotalDraft?.Draft),
        preload: cleanText(draft.TotalDraft?.Preload),
        materialList: cleanText(draft.TotalDraft?.MaterialList)
      })
    }) : undefined,
    note: 'editable template package ZIP (template.json, materials, beats) plus draft info, served anonymously because the template is free; pass includeDraft to also return the raw draft JSON strings',
    expiryNote: 'signed package URL expires; refetch templatePackage instead of storing the URL'
  });
}

export async function transferId(uid) {
  const value = String(uid ?? '').trim();
  if (!/^\d{10,}$/.test(value)) fail('CAPCUT_INVALID_INPUT', 'uid must be a numeric CapCut creator uid');
  const data = await editPost('/lv/v1/web/transfer_id', { uid: value });
  if (!data.public_id) fail('CAPCUT_NOT_FOUND', `CapCut uid ${value} did not resolve to a public_id`);
  return prune({ uid: value, publicId: data.public_id, profileUrl: `${WEB}/profile/${data.public_id}` });
}

function creatorRef(input) {
  const value = String(input ?? '').trim();
  const inUrl = value.match(/\/profile\/([A-Za-z0-9_-]{20,})/);
  if (inUrl) return { public_id: inUrl[1] };
  if (/^\d{10,}$/.test(value)) return { uid: value };
  if (/^[A-Za-z0-9_-]{20,}$/.test(value)) return { public_id: value };
  fail('CAPCUT_INVALID_INPUT', 'creator public_id, numeric uid, or capcut.com/profile URL is required; username lookup is not live');
}

export async function creatorProfile(input) {
  const ref = creatorRef(input);
  const data = await editPost('/lv/v1/web/homepage/profile', ref);
  if (!data.public_id && !data.uid) fail('CAPCUT_NOT_FOUND', 'CapCut creator was not found');
  return prune({
    uid: data.uid ? String(data.uid) : undefined,
    publicId: data.public_id,
    name: cleanText(data.name),
    avatarUrl: cleanText(data.avatar_url),
    description: cleanText(data.description),
    profileUrl: data.public_id ? `${WEB}/profile/${data.public_id}` : undefined,
    isCreator: data.is_creator,
    isAppVideoCreator: data.is_app_video_creator,
    isWebVideoCreator: data.is_web_video_creator,
    isWebPicCreator: data.is_web_pic_creator,
    accountStatus: int(data.account_status),
    accountStatusName: Number(data.account_status) === 1 ? 'active' : `status ${data.account_status}`,
    isConnectUser: data.is_connect_user
  });
}

async function resolveUid(input) {
  const ref = creatorRef(input);
  if (ref.uid) return ref.uid;
  const profile = await creatorProfile(input);
  if (!profile.uid) fail('CAPCUT_NOT_FOUND', 'CapCut creator public_id did not resolve to a numeric uid');
  return profile.uid;
}

const creatorSummary = user => prune({
  uid: user?.uid ? String(user.uid) : undefined,
  username: cleanText(user?.unique_id),
  name: cleanText(user?.name),
  avatarUrl: cleanText(user?.avatar_url),
  description: cleanText(user?.description),
  creatorLevel: int(user?.creator_info?.level),
  creatorLevelV2: int(user?.creator_info?.level_v2),
  creatorScore: int(user?.creator_info?.score_v2),
  isAgency: user?.is_agency
});

export async function followerCounts(input) {
  const uid = await resolveUid(input);
  const data = await feedPost('/lv/v1/homepage/profile', `{"uid":${uid}}`);
  const user = data.user || {};
  if (!user.uid) fail('CAPCUT_NOT_FOUND', `CapCut creator uid ${uid} was not found on the app profile plane`);
  const statistics = data.user_statistics || {};
  return prune({
    ...creatorSummary(user),
    followerCount: int(user.relation_info?.statistics?.follower_count),
    followingCount: int(user.relation_info?.statistics?.following_count),
    statistics: prune({
      templateCount: int(statistics.template_count),
      workCount: int(statistics.work_count),
      videoWorkCount: int(statistics.video_work_count),
      likeCount: int(statistics.like_count),
      favoriteCount: int(statistics.favorite_count),
      replicateWorkCount: int(statistics.replicate_work_count),
      effectCount: int(statistics.effect_count),
      businessTemplateCount: int(statistics.business_template_count)
    })
  });
}

async function relationList(kind, input, options = {}) {
  const uid = await resolveUid(input);
  const cursor = String(options.cursor ?? '0').trim();
  if (!/^\d+$/.test(cursor)) fail('CAPCUT_INVALID_INPUT', 'cursor must be a non-negative integer cursor from the previous page');
  const count = clamp(options.count, 20, 1, 20);
  const data = await feedPost(`/lv/v1/relation/${kind}_list`, `{"uid":${uid},"count":${count},"cursor":${cursor}}`);
  const users = (data.relation_list || []).map(entry => creatorSummary(entry.user || entry));
  return prune({
    uid,
    label: kind === 'follower' ? 'Follower List' : 'Following List',
    count: users.length,
    hasMore: data.has_more,
    nextCursor: data.next_cursor !== undefined ? String(data.next_cursor) : undefined,
    [kind === 'follower' ? 'followers' : 'following']: users
  });
}

export async function followerList(input, options = {}) { return relationList('follower', input, options); }

export async function followingList(input, options = {}) { return relationList('following', input, options); }

export async function creatorTemplates(input, options = {}) {
  const ref = creatorRef(input);
  const data = await editPost('/lv/v1/cc_web/homepage/profile/templates', {
    cursor: String(options.cursor ?? '0'), count: 20, uid: ref.uid || '', public_id: ref.public_id || '',
    status_list: [], template_type_list: [1]
  });
  const templates = (data.templates || []).map(item => prune({
    id: String(item.id || '') || undefined,
    title: cleanText(item.title),
    url: item.id ? detailUrl(String(item.id)) : undefined,
    useCount: int(item.usage_amount),
    likeCount: int(item.like_count),
    favoriteCount: int(item.favorite_count),
    shareCount: int(item.share_count),
    playCount: int(item.play_amount),
    durationMs: int(item.duration),
    slotCount: int(item.fragment_count),
    createdAt: iso(item.create_time)
  }));
  const author = data.templates?.[0]?.author || {};
  return prune({
    hasMore: data.has_more,
    nextCursor: data.new_cursor ? String(data.new_cursor) : undefined,
    creator: prune({
      uid: author.web_uid ? String(author.web_uid) : undefined,
      username: cleanText(author.unique_id),
      name: cleanText(author.name),
      creatorLevel: int(author.creator_info?.level),
      creatorLevelV2: int(author.creator_info?.level_v2),
      creatorScore: int(author.creator_info?.score_v2),
      isAgency: author.is_agency
    }),
    templates
  });
}

export async function creatorShowcase(input, options = {}) {
  const ref = creatorRef(input);
  const data = await editPost('/lv/v1/cc_web/homepage/profile/show_case', {
    cursor: String(options.cursor ?? '0'), count: 20, uid: ref.uid || '', public_id: ref.public_id || ''
  });
  const showcase = (data.show_case_list || []).map(item => prune({
    id: String(item.file_id || item.id || '') || undefined,
    title: cleanText(item.title || item.name),
    createdAt: iso(item.create_time)
  }));
  return prune({
    hasMore: data.has_more,
    nextCursor: cleanText(data.next_cursor),
    showcase,
    showcaseNote: showcase.length
      ? 'showcase items are mapped defensively (id/title/createdAt); the non-empty showcase shape is not fully proven'
      : 'showcase endpoint answered live with an empty list for this creator; showcase content is only present when the creator has showcase items'
  });
}

export async function stalkCreator(input, options = {}) {
  const ref = creatorRef(input);
  const transferred = ref.uid ? await transferId(ref.uid) : undefined;
  const profileInput = transferred?.publicId || input;
  const profile = await creatorProfile(profileInput);
  const uid = profile.uid || ref.uid;
  const [templates, showcase, counts] = await Promise.all([
    creatorTemplates(profileInput, options),
    creatorShowcase(profileInput, options),
    uid ? followerCounts(uid) : Promise.resolve(undefined)
  ]);
  return prune({
    profile: prune({ ...profile, username: counts?.username || templates.creator?.username,
      creatorLevel: counts?.creatorLevel ?? templates.creator?.creatorLevel,
      creatorLevelV2: counts?.creatorLevelV2 ?? templates.creator?.creatorLevelV2,
      creatorScore: counts?.creatorScore ?? templates.creator?.creatorScore,
      isAgency: counts?.isAgency ?? templates.creator?.isAgency,
      followerCount: counts?.followerCount, followingCount: counts?.followingCount, statistics: counts?.statistics }),
    transferId: transferred,
    templates: templates.templates,
    templatesHasMore: templates.hasMore,
    templatesNextCursor: templates.nextCursor,
    showcase: showcase.showcase,
    showcaseHasMore: showcase.hasMore,
    showcaseNote: showcase.showcaseNote
  });
}

