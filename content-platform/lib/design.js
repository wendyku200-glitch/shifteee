// ============================================================
// content/design.js — 統一品牌平面設計（SVG → PNG）
//
// 用純 SVG 生成「統一視覺」貼文圖，再用 puppeteer（已隨
// whatsapp-web.js 安裝）渲染成 PNG。瀏覽器不可用時退回 SVG。
//
// 尺寸：xiaohongshu 1080×1440（3:4 直圖）、instagram 1080×1080
// ============================================================
'use strict';

const fs = require('fs');
const path = require('path');

const SIZES = {
  xiaohongshu: { w: 1080, h: 1440 },
  instagram: { w: 1080, h: 1080 }
};

function palette(brand = {}) {
  return {
    primary: brand.primary_color || '#128c7e',
    secondary: brand.secondary_color || '#0d6b5f',
    accent: brand.accent_color || '#ffe082',
    text: brand.text_color || '#ffffff'
  };
}

function escapeXml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// 中文/英文依字符數換行（CJK 全形約當 1.7 寬）
function wrapText(text, maxChars) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  const lines = [];
  let cur = '';
  let curW = 0;
  const widthOf = (ch) => (/[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/.test(ch) ? 1.7 : 1);
  for (const ch of s) {
    const w = widthOf(ch);
    if (curW + w > maxChars) {
      if (cur) lines.push(cur.trim());
      cur = ch;
      curW = w;
    } else {
      cur += ch;
      curW += w;
    }
  }
  if (cur) lines.push(cur.trim());
  return lines.slice(0, 6);
}

function buildPostSvg({ brand = {}, title = '', subtitle = '', topic = '', platform = 'instagram' }) {
  const { w, h } = SIZES[platform] || SIZES.instagram;
  const p = palette(brand);
  const margin = Math.round(w * 0.08);

  const logo = escapeXml(brand.logo_text || 'B');
  const brandName = escapeXml(brand.brand_name || '我的品牌');
  const tagline = escapeXml(brand.tagline || '');
  const url = escapeXml((brand.website_url || 'https://yourdomain.com').replace(/^https?:\/\//, ''));
  const handleIG = escapeXml((brand.handle_ig || '').replace(/^@/, ''));

  const titleSize = h > w ? 96 : 76;
  const maxTitleChars = h > w ? 9 : 12;
  const titleLines = wrapText(title || topic, maxTitleChars);

  const subSize = h > w ? 40 : 36;
  const subLines = wrapText(subtitle || tagline || '', h > w ? 16 : 22);

  const titleLineHeight = Math.round(titleSize * 1.22);
  const titleBlock = titleLineHeight * titleLines.length;
  const subLineHeight = Math.round(subSize * 1.35);
  const subBlock = subLineHeight * subLines.length;

  const startY = Math.round(h / 2 - (titleBlock + (subLines.length ? subBlock + 40 : 0)) / 2);

  let titleSpans = '';
  let ty = startY;
  for (const line of titleLines) {
    const cx = Math.round(w / 2);
    titleSpans += `<tspan x="${cx}" y="${Math.round(ty)}">${escapeXml(line)}</tspan>`;
    ty += titleLineHeight;
  }
  let subSpans = '';
  let sy = ty + (subLines.length ? 40 : 0);
  for (const line of subLines) {
    subSpans += `<tspan x="${Math.round(w / 2)}" y="${Math.round(sy)}">${escapeXml(line)}</tspan>`;
    sy += subLineHeight;
  }

  const footerY = h - Math.round(h * 0.09);
  const logoBox = Math.round(h * 0.07);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.secondary}" />
      <stop offset="1" stop-color="${p.primary}" />
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)" />
  <circle cx="${w - margin}" cy="${margin}" r="${Math.round(w * 0.22)}" fill="${p.accent}" opacity="0.14" />
  <circle cx="${margin}" cy="${h - Math.round(h * 0.3)}" r="${Math.round(w * 0.18)}" fill="${p.accent}" opacity="0.10" />

  <g font-family="Helvetica, Arial, sans-serif">
    <rect x="${margin}" y="${margin}" width="${logoBox}" height="${logoBox}" rx="${Math.round(h * 0.016)}" fill="${p.accent}" />
    <text x="${margin + Math.round(logoBox / 2)}" y="${margin + Math.round(logoBox * 0.72)}" font-size="${Math.round(logoBox * 0.6)}" font-weight="bold" fill="${p.secondary}" text-anchor="middle">${logo}</text>
    <text x="${margin + logoBox + 24}" y="${margin + Math.round(logoBox * 0.62)}" font-size="${Math.round(logoBox * 0.48)}" font-weight="bold" fill="${p.text}" text-anchor="start">${brandName}</text>
  </g>

  <text text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="bold" font-size="${titleSize}" fill="${p.text}">
    ${titleSpans}
  </text>
  ${subLines.length ? `<text text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${subSize}" fill="${p.text}" opacity="0.9">${subSpans}</text>` : ''}

  <g font-family="Helvetica, Arial, sans-serif">
    <rect x="${margin}" y="${footerY}" width="${w - margin * 2}" height="${Math.round(h * 0.062)}" rx="${Math.round(h * 0.02)}" fill="${p.accent}" />
    <text x="${Math.round(w / 2)}" y="${Math.round(footerY + h * 0.040)}" font-size="${Math.round(h * 0.028)}" font-weight="bold" fill="${p.secondary}" text-anchor="middle">了解更多 →</text>
    <text x="${Math.round(w / 2)}" y="${footerY + Math.round(h * 0.062) + 48}" font-size="${Math.round(h * 0.026)}" fill="${p.text}" opacity="0.9" text-anchor="middle">${url}${handleIG ? '  ·  @' + handleIG : ''}</text>
  </g>
</svg>`;
}

// —— puppeteer 渲染 SVG → PNG，失敗時回退 SVG ——
let _browser = null;

async function renderPng(svg, width, height, outPng) {
  try {
    let puppeteer;
    try { puppeteer = require('puppeteer'); } catch (e) { throw new Error('puppeteer not available'); }

    if (!_browser) {
      _browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--font-render-hinting=none']
      });
    }
    const page = await _browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;width:${width}px;height:${height}px}svg{display:block}</style></head><body>${svg}</body></html>`;
    await page.setContent(html, { waitUntil: 'load', timeout: 15000 });
    await new Promise((r) => setTimeout(r, 250));
    await page.screenshot({ path: outPng, type: 'png', clip: { x: 0, y: 0, width, height } });
    await page.close();
    return outPng;
  } catch (e) {
    console.warn('[design] PNG 渲染失敗，回退 SVG:', e.message);
    return null;
  }
}

// 生成貼文圖片。回傳 { file, svgFile, width, height, isSvg }
async function generatePostImage({ brand = {}, title = '', subtitle = '', topic = '', platform = 'instagram', outDir }) {
  const { w, h } = SIZES[platform] || SIZES.instagram;
  const svg = buildPostSvg({ brand, title, subtitle, topic, platform });
  const dir = outDir || path.join(__dirname, '..', 'public', 'generated');
  fs.mkdirSync(dir, { recursive: true });

  const slug = (slugify(title || topic || 'post') || 'post').slice(0, 40);
  const stamp = Date.now();
  const svgPath = path.join(dir, `${slug}-${platform}-${stamp}.svg`);
  fs.writeFileSync(svgPath, svg, 'utf8');

  const pngPath = svgPath.replace(/\.svg$/, '.png');
  const rendered = await renderPng(svg, w, h, pngPath);

  return { file: rendered || svgPath, svgFile: svgPath, width: w, height: h, isSvg: !rendered };
}

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// 將本地相對路徑轉成公開 URL（供 IG Graph API image_url 用）
function publicUrlFor(fileRel, baseUrl) {
  const base = (baseUrl || process.env.PUBLIC_BASE_URL || '').replace(/\/$/, '');
  if (!base) return null;
  return `${base}/${String(fileRel).replace(/^\/+/, '')}`;
}

async function closeBrowser() {
  if (_browser) {
    try { await _browser.close(); } catch (e) {}
    _browser = null;
  }
}

module.exports = { SIZES, palette, buildPostSvg, wrapText, generatePostImage, renderPng, publicUrlFor, slugify, closeBrowser };