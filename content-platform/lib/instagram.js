// ============================================================
// content-platform/lib/instagram.js — IG Graph API 出文（多租戶）
//
// 每個工作空間用自己嘅 access_token / ig_user_id（由 callers 傳入），
// 唔再好似舊版咁淨係讀 env。
// ============================================================
'use strict';

function isConfigured(ws = {}) {
  return Boolean(ws.ig_access_token && ws.ig_user_id);
}

function wrapError(data, fallback) {
  const e = new Error((data && data.error && data.error.message) || fallback);
  e.code = data && data.error && data.error.code;
  e.suberror = data && data.error && data.error.error_subcode;
  return e;
}

async function createContainer({ imageUrl, caption, accessToken, igUserId, graphVersion }) {
  const gv = graphVersion || 'v21.0';
  const base = `https://graph.facebook.com/${gv}/${igUserId}/media`;
  const qs = new URLSearchParams({ image_url: imageUrl, access_token: accessToken });
  if (caption) qs.set('caption', caption);
  const resp = await fetch(`${base}?${qs.toString()}`, { method: 'POST' });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) throw wrapError(data, `IG create container ${resp.status}`);
  return data.id;
}

async function publishContainer({ creationId, accessToken, igUserId, graphVersion }) {
  const gv = graphVersion || 'v21.0';
  const base = `https://graph.facebook.com/${gv}/${igUserId}/media_publish`;
  const qs = new URLSearchParams({ creation_id: creationId, access_token: accessToken });
  const resp = await fetch(`${base}?${qs.toString()}`, { method: 'POST' });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) throw wrapError(data, `IG publish ${resp.status}`);
  return data.id;
}

async function publishImage({ imageUrl, caption, accessToken, igUserId, graphVersion }) {
  const containerId = await createContainer({ imageUrl, caption, accessToken, igUserId, graphVersion });
  const mediaId = await publishContainer({ creationId: containerId, accessToken, igUserId, graphVersion });
  return { containerId, mediaId };
}

async function createCarouselItem({ imageUrl, accessToken, igUserId, graphVersion }) {
  const gv = graphVersion || 'v21.0';
  const base = `https://graph.facebook.com/${gv}/${igUserId}/media`;
  const qs = new URLSearchParams({ image_url: imageUrl, is_carousel_item: 'true', access_token: accessToken });
  const resp = await fetch(`${base}?${qs.toString()}`, { method: 'POST' });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) throw wrapError(data, `IG carousel item ${resp.status}`);
  return data.id;
}

async function createCarouselContainer({ children, caption, accessToken, igUserId, graphVersion }) {
  const gv = graphVersion || 'v21.0';
  const base = `https://graph.facebook.com/${gv}/${igUserId}/media`;
  const qs = new URLSearchParams({ media_type: 'CAROUSEL', children: children.join(','), access_token: accessToken });
  if (caption) qs.set('caption', caption);
  const resp = await fetch(`${base}?${qs.toString()}`, { method: 'POST' });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) throw wrapError(data, `IG carousel container ${resp.status}`);
  return data.id;
}

async function publishCarousel({ imageUrls, caption, accessToken, igUserId, graphVersion }) {
  const children = [];
  for (const imageUrl of imageUrls) {
    children.push(await createCarouselItem({ imageUrl, accessToken, igUserId, graphVersion }));
  }
  const carouselId = await createCarouselContainer({ children, caption, accessToken, igUserId, graphVersion });
  const mediaId = await publishContainer({ creationId: carouselId, accessToken, igUserId, graphVersion });
  return { carouselId, mediaId, children };
}

module.exports = { isConfigured, publishImage, publishCarousel, createContainer, publishContainer, createCarouselItem, createCarouselContainer };