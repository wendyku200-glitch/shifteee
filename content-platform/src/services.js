// ============================================================
// content-platform/src/services.js — 多租戶服務層
//
// 將 lib/ 純邏輯（hooks / copy / design / ig / xhs）接上多租戶模型。
// ============================================================
'use strict';

const { Op } = require('sequelize');
const config = require('./config');
const hooks = require('../lib/hooks');
const copy = require('../lib/copy');
const design = require('../lib/design');
const ig = require('../lib/instagram');
const xhs = require('../lib/xiaohongshu');
const { HOOK_LIBRARY } = hooks;

function defaultBrandFields(workspace = {}) {
  return {
    name: workspace.name || '我的品牌',
    brand_name: '',
    tagline: '',
    logo_text: 'B',
    primary_color: '#128c7e',
    secondary_color: '#0d6b5f',
    accent_color: '#ffe082',
    text_color: '#ffffff',
    website_url: '',
    handle_ig: '',
    handle_xhs: '',
    tone: '親切、直接、實用',
    product_description: '',
    target_audience: '',
    default_hashtags: ''
  };
}

async function ensureBrand(models, workspace) {
  let brand = await models.BrandProfile.findOne({ where: { workspace_id: workspace.id } });
  if (!brand) brand = await models.BrandProfile.create({ workspace_id: workspace.id, ...defaultBrandFields(workspace) });
  return brand;
}

// IG 連線：workspace 覆蓋 > 環境變數 fallback
function igConfig(workspace = {}) {
  return {
    accessToken: workspace.ig_access_token || process.env.IG_ACCESS_TOKEN || '',
    igUserId: workspace.ig_user_id || process.env.IG_USER_ID || '',
    graphVersion: workspace.ig_graph_version || process.env.META_GRAPH_VERSION || 'v21.0'
  };
}

async function seedGlobalHooks(models) {
  // 按 platform + template 去重，缺咗先補（唔會整走已存在嘅 hook）
  const existing = await models.HookBank.findAll({ where: { workspace_id: null } });
  const seen = new Set(existing.map((h) => `${h.platform}::${h.template}`));
  const toAdd = HOOK_LIBRARY.filter((h) => !seen.has(`${h.platform}::${h.template}`));
  if (toAdd.length) {
    await models.HookBank.bulkCreate(toAdd.map((h) => ({ ...h, workspace_id: null, is_custom: false })));
    console.log(`📚 已補入 ${toAdd.length} 條新內建 Hook 公式`);
  }
}

function imageUrlFor(rel) {
  if (!config.publicBaseUrl) return null;
  return `${config.publicBaseUrl}/${String(rel).replace(/^\/+/, '')}`;
}

function igCaption(post) {
  return [post.title, post.body, post.cta, post.hashtags].filter(Boolean).join('\n\n').slice(0, 2200);
}

// 出文：instagram 用 workspace 自己嘅 token；xiaohongshu 標 ready
async function publishPost(post, models) {
  if (post.platform === 'instagram') {
    const ws = await models.Workspace.findByPk(post.workspace_id);
    const cfg = igConfig(ws || {});
    if (!cfg.accessToken || !cfg.igUserId) {
      post.status = 'failed';
      post.error_message = '呢個工作空間未設定 IG（IG_ACCESS_TOKEN / IG_USER_ID）';
      await post.save();
      return;
    }
    post.status = 'publishing';
    await post.save();
    try {
      const images = JSON.parse(post.image_paths || '[]');
      const urls = images.map((r) => imageUrlFor(r)).filter(Boolean);
      if (urls.length === 0) throw new Error('無公開網址（設 CONTENT_PUBLIC_BASE_URL）或圖片');
      const res = urls.length > 1
        ? await ig.publishCarousel({ imageUrls: urls, caption: igCaption(post), ...cfg })
        : await ig.publishImage({ imageUrl: urls[0], caption: igCaption(post), ...cfg });
      post.status = 'published';
      post.published_at = new Date();
      post.platform_post_id = res.mediaId;
      post.error_message = null;
      console.log(`[cp] IG 已發佈 post #${post.id} (media ${res.mediaId})`);
    } catch (e) {
      post.status = 'failed';
      post.error_message = e.message;
      console.error(`[cp] IG 發佈失敗 post #${post.id}:`, e.message);
    }
    await post.save();
  } else if (post.platform === 'xiaohongshu' || post.platform === 'both') {
    post.status = 'ready';
    await post.save();
  }
}

// —— 排程器（全局，逐 workspace 處理 due posts）——
let timer = null;

async function tick(models) {
  try {
    const due = await models.Post.findAll({
      where: { status: 'approved', scheduled_at: { [Op.lte]: new Date() } },
      order: [['scheduled_at', 'ASC']]
    });
    for (const p of due) {
      try { await publishPost(p, models); } catch (e) { console.error('[cp-scheduler]', e.message); }
    }
  } catch (e) {
    console.error('[cp-scheduler] tick error:', e.message);
  }
}

function startScheduler(models) {
  if (timer) return;
  tick(models);
  timer = setInterval(() => tick(models), 30000);
  if (timer.unref) timer.unref();
  console.log('🗓️  內容平台排程器已啟動（每 30 秒檢查 due posts）');
}

function stopScheduler() {
  if (timer) { clearInterval(timer); timer = null; }
}

module.exports = {
  hooks, copy, design, ig, xhs,
  defaultBrandFields, ensureBrand, igConfig, seedGlobalHooks,
  publishPost, imageUrlFor, igCaption, startScheduler, stopScheduler, tick
};