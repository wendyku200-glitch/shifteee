// ============================================================
// content-platform/src/routes.js — auth + 多租戶 API
// ============================================================
'use strict';

const path = require('path');
const fs = require('fs');
const express = require('express');
const auth = require('./auth');
const views = require('./views');
const billing = require('./billing');

function serialize(p) {
  return p && p.toJSON ? p.toJSON() : p;
}

function safeSlug(name) {
  const base = String(name || 'workspace').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-').replace(/^-+|-+$/g, '') || 'workspace';
  return base.slice(0, 30);
}

const BRAND_FIELDS = [
  'name', 'brand_name', 'tagline', 'logo_text', 'primary_color', 'secondary_color',
  'accent_color', 'text_color', 'website_url', 'handle_ig', 'handle_xhs', 'tone',
  'product_description', 'target_audience', 'default_hashtags'
];

function payPage(name, title, msg, ok) {
  return `<!DOCTYPE html><html lang="zh-HK"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
<style>body{font-family:Arial,"PingFang HK",sans-serif;background:#f6f8f9;display:flex;align-items:center;justify-content:center;height:100vh;margin:0}.card{background:#fff;padding:32px;border-radius:14px;text-align:center;box-shadow:0 2px 12px rgba(0,0,0,.08);max-width:420px}.card h1{font-size:22px;margin:0 0 8px}.card p{color:#667;margin:0 0 20px}.card a{display:inline-block;background:#128c7e;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none}</style></head><body><div class="card"><h1>${ok ? '✅' : '⚠️'} ${title}</h1><p>${msg}</p><a href="/app">返去 ${name}</a></div></body></html>`;
}
function successHtml(name) { return payPage(name, '付款完成', '多謝你！計劃已經生效，可以開始用喇。', true); }
function cancelHtml(name) { return payPage(name, '付款取消', '你取消咗付款，帳戶維持原計劃。', false); }

function register(app, models, services) {
  const requireAuth = auth.requireAuth(models);
  const generatedDir = () => path.join(__dirname, '..', 'public', 'generated');

  // ——— 頁面 ———
  app.get('/', (req, res) => {
    if (auth.currentUserId(req)) return res.redirect('/app');
    res.type('html').send(views.landing());
  });
  app.get('/login', (req, res) => {
    if (auth.currentUserId(req)) return res.redirect('/app');
    res.type('html').send(views.landing({ login: true }));
  });
  app.get('/app', requireAuth, (req, res) => {
    res.type('html').send(views.app({ user: req.user, workspaces: req.workspaces, workspace: req.workspace }));
  });
  app.get('/terms', (req, res) => res.type('html').send(views.terms()));
  app.get('/privacy', (req, res) => res.type('html').send(views.privacy()));

  // ——— 認證 ———
  app.post('/api/auth/signup', async (req, res) => {
    try {
      const email = String((req.body && req.body.email) || '').trim().toLowerCase();
      const password = String((req.body && req.body.password) || '');
      const name = String((req.body && req.body.name) || '').trim() || email.split('@')[0];
      if (!/.+@.+\..+/.test(email)) return res.status(400).json({ error: '請輸入有效電郵' });
      if (password.length < 8) return res.status(400).json({ error: '密碼至少 8 個字元' });

      const exists = await models.User.findOne({ where: { email } });
      if (exists) return res.status(409).json({ error: '呢個電郵已經註冊咗' });

      const user = await models.User.create({ email, name, password_hash: auth.hashPassword(password) });
      const workspace = await models.Workspace.create({ name: name || '我的工作空間', slug: safeSlug(name), quota_month: billing.currentMonth() });
      await models.BrandProfile.create({ workspace_id: workspace.id, ...services.defaultBrandFields(workspace) });
      await models.Membership.create({ user_id: user.id, workspace_id: workspace.id, role: 'owner' });

      auth.setSessionCookie(res, auth.issueToken(user.id));
      res.json({ ok: true, redirect: '/app' });
    } catch (e) {
      console.error('[cp] signup error:', e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const email = String((req.body && req.body.email) || '').trim().toLowerCase();
      const password = String((req.body && req.body.password) || '');
      const user = await models.User.findOne({ where: { email } });
      if (!user || !auth.verifyPassword(password, user.password_hash)) {
        return res.status(401).json({ error: '電郵或密碼錯誤' });
      }
      auth.setSessionCookie(res, auth.issueToken(user.id));
      res.json({ ok: true, redirect: '/app' });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    auth.clearSessionCookie(res);
    res.json({ ok: true });
  });

  // ——— 工作空間 / 使用者 ———
  app.get('/api/me', requireAuth, (req, res) => {
    res.json({
      user: serialize(req.user),
      workspaces: req.workspaces.map(serialize),
      currentWorkspaceId: req.workspace ? req.workspace.id : null
    });
  });

  app.post('/api/workspaces', requireAuth, async (req, res) => {
    try {
      const name = String((req.body && req.body.name) || '').trim() || '新工作空間';
      let slug = safeSlug(name);
      let n = 1;
      while (await models.Workspace.findOne({ where: { slug } })) { slug = `${safeSlug(name)}-${n++}`; }
      const workspace = await models.Workspace.create({ name, slug, quota_month: billing.currentMonth() });
      await models.BrandProfile.create({ workspace_id: workspace.id, ...services.defaultBrandFields(workspace) });
      await models.Membership.create({ user_id: req.user.id, workspace_id: workspace.id, role: 'owner' });
      res.json({ ok: true, workspace: serialize(workspace) });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/workspace/switch', requireAuth, (req, res) => {
    const id = Number((req.body && req.body.workspaceId) || 0);
    if (!id || !req.workspaces.some((w) => w.id === id)) {
      return res.status(400).json({ error: '無效工作空間' });
    }
    res.cookie('cp_ws', String(id), { httpOnly: true, sameSite: 'lax', path: '/' });
    res.json({ ok: true });
  });

  // ——— 品牌 ———
  app.get('/api/brand', requireAuth, async (req, res) => {
    const brand = await services.ensureBrand(models, req.workspace);
    res.json({ brand: serialize(brand) });
  });

  app.post('/api/brand', requireAuth, async (req, res) => {
    try {
      const brand = await services.ensureBrand(models, req.workspace);
      for (const f of BRAND_FIELDS) {
        if (req.body && req.body[f] !== undefined) brand[f] = req.body[f];
      }
      await brand.save();
      res.json({ ok: true, brand: serialize(brand) });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // ——— IG 連線（貼 token；日後做 Meta OAuth）———
  app.post('/api/workspace/ig', requireAuth, async (req, res) => {
    try {
      const ws = req.workspace;
      if (req.body && req.body.ig_access_token !== undefined) ws.ig_access_token = req.body.ig_access_token;
      if (req.body && req.body.ig_user_id !== undefined) ws.ig_user_id = req.body.ig_user_id;
      if (req.body && req.body.ig_graph_version !== undefined) ws.ig_graph_version = req.body.ig_graph_version;
      await ws.save();
      res.json({ ok: true, workspace: serialize(ws) });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.get('/api/status', requireAuth, (req, res) => {
    const llm = require('../lib/llm');
    res.json({
      llm: { configured: llm.isConfigured(), provider: llm.provider() },
      instagram: { configured: services.ig.isConfigured(req.workspace) },
      xiaohongshu: { mode: '半自動（發佈包）', configured: true },
      public_base_url: require('./config').publicBaseUrl || null,
      stripe: { configured: billing.isConfigured() },
      plans: billing.PLANS
    });
  });

  // ——— 熱門 Hook 分析 ———
  app.get('/api/hooks', requireAuth, async (req, res) => {
    try {
      const platform = String(req.query.platform || 'both');
      const topic = String(req.query.topic || '我的產品').trim() || '我的產品';
      const count = Number(req.query.count || 6);
      const brand = await services.ensureBrand(models, req.workspace);
      const result = await services.hooks.analyzeHooks({ platform, topic, brand, count });
      res.json(result);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // ——— 生成貼文（Hook + 文案 + 設計 → 草稿）———
  app.post('/api/generate', requireAuth, async (req, res) => {
    try {
      const platform = String((req.body && req.body.platform) || 'both');
      const topic = String((req.body && req.body.topic) || '我的產品').trim() || '我的產品';
      const hookText = String((req.body && req.body.hook) || '').trim();
      const scheduled_at = (req.body && req.body.scheduled_at) || null;

      const m = billing.currentMonth();
      if (req.workspace.quota_month !== m) {
        req.workspace.quota_month = m;
        req.workspace.quota_used = 0;
      }

      if (req.workspace.plan !== 'pro' && req.workspace.plan !== 'agency' &&
          req.workspace.quota_used >= req.workspace.quota_limit) {
        return res.status(403).json({ error: `已達今月配額（${req.workspace.quota_limit}），請升級計劃` });
      }

      const brand = await services.ensureBrand(models, req.workspace);
      const platforms = platform === 'both' ? ['xiaohongshu', 'instagram'] : [platform];

      let hook = hookText;
      if (!hook) {
        const analysis = await services.hooks.analyzeHooks({ platform, topic, brand, count: 1 });
        hook = (analysis.hooks[0] && analysis.hooks[0].text) || `${topic}原來咁簡單`;
      }

      const copies = await services.copy.generateCopy({ platform, topic, hook: { text: hook }, brand });

      const posts = [];
      for (const p of platforms) {
        const c = copies[p] || {};
        const img = await services.design.generatePostImage({
          brand, title: hook, subtitle: brand.tagline || topic, topic, platform: p, outDir: generatedDir()
        });
        const rel = path.relative(path.join(__dirname, '..', 'public'), img.file).split(path.sep).join('/');
        const post = await models.Post.create({
          workspace_id: req.workspace.id,
          status: 'draft',
          platform: p,
          topic,
          title: c.title || hook,
          body: c.body || '',
          hashtags: c.hashtags || '',
          cta: c.cta || '',
          image_paths: JSON.stringify([rel]),
          scheduled_at: scheduled_at ? new Date(scheduled_at) : null,
          raw_data: JSON.stringify({ hook, copy: c, image: rel })
        });
        posts.push(post);
      }

      req.workspace.quota_used = (req.workspace.quota_used || 0) + posts.length;
      await req.workspace.save();

      res.json({ ok: true, posts: posts.map(serialize) });
    } catch (e) {
      console.error('[cp] generate error:', e);
      res.status(500).json({ error: e.message });
    }
  });

  // ——— 上傳圖片（raw bytes，唔使 multer）———
  app.post('/api/upload', requireAuth, express.raw({ type: ['image/*'], limit: '15mb' }), async (req, res) => {
    try {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) return res.status(400).json({ error: '請上傳圖片' });
      const ct = String(req.headers['content-type'] || 'image/png');
      let ext = (ct.split('/')[1] || 'png').toLowerCase().replace('jpeg', 'jpg');
      if (!['png', 'jpg', 'webp', 'gif'].includes(ext)) ext = 'png';
      fs.mkdirSync(generatedDir(), { recursive: true });
      const filename = `upload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      fs.writeFileSync(path.join(generatedDir(), filename), req.body);
      res.json({ ok: true, url: `generated/${filename}` });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // ——— 上傳圖片 → 生成 Carousel（多圖貼文）———
  app.post('/api/generate/carousel', requireAuth, async (req, res) => {
    try {
      const topic = String((req.body && req.body.topic) || '我的品牌').trim() || '我的品牌';
      const platform = String((req.body && req.body.platform) || 'xiaohongshu');
      const images = (req.body && req.body.images) || [];
      if (!Array.isArray(images) || images.length === 0) return res.status(400).json({ error: '請先上傳圖片' });

      const brand = await services.ensureBrand(models, req.workspace);

      // 封面 slide（用品牌設計）
      const cover = await services.design.generatePostImage({
        brand, title: topic, subtitle: brand.tagline || topic, topic, platform, outDir: generatedDir()
      });
      const coverRel = path.relative(path.join(__dirname, '..', 'public'), cover.file).split(path.sep).join('/');

      // 文案
      const copies = await services.copy.generateCopy({ platform, topic, hook: { text: topic }, brand });
      const c = copies[platform] || copies.xiaohongshu || {};

      // 只接受上傳返嚟嘅 generated/* 圖片
      const valid = images.filter((rel) => /^generated\//.test(String(rel))).map((r) => String(r).replace(/^\/+/, ''));
      const allImages = [coverRel, ...valid];

      const post = await models.Post.create({
        workspace_id: req.workspace.id,
        status: 'draft',
        platform,
        topic,
        title: c.title || topic,
        body: c.body || '',
        hashtags: c.hashtags || '',
        cta: c.cta || '',
        image_paths: JSON.stringify(allImages),
        raw_data: JSON.stringify({ carousel: true, cover: coverRel })
      });

      req.workspace.quota_used = (req.workspace.quota_used || 0) + 1;
      await req.workspace.save();

      res.json({ ok: true, post: serialize(post) });
    } catch (e) {
      console.error('[cp] carousel error:', e);
      res.status(500).json({ error: e.message });
    }
  });

  // ——— 貼文列表／詳情（只限自己 workspace）———
  app.get('/api/posts', requireAuth, async (req, res) => {
    const posts = await models.Post.findAll({ where: { workspace_id: req.workspace.id }, order: [['id', 'DESC']] });
    res.json({ posts: posts.map(serialize) });
  });

  app.get('/api/posts/:id', requireAuth, async (req, res) => {
    const post = await models.Post.findOne({ where: { id: req.params.id, workspace_id: req.workspace.id } });
    if (!post) return res.status(404).json({ error: 'not found' });
    res.json({ post: serialize(post) });
  });

  // ——— 審批 / 發佈動作 ———
  app.post('/api/posts/:id/approve', requireAuth, async (req, res) => {
    try {
      const post = await models.Post.findOne({ where: { id: req.params.id, workspace_id: req.workspace.id } });
      if (!post) return res.status(404).json({ error: 'not found' });
      if (req.body && req.body.scheduled_at !== undefined) {
        post.scheduled_at = req.body.scheduled_at ? new Date(req.body.scheduled_at) : null;
      }
      post.status = 'approved';
      post.error_message = null;
      await post.save();
      res.json({ ok: true, post: serialize(post) });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/posts/:id/reject', requireAuth, async (req, res) => {
    try {
      const post = await models.Post.findOne({ where: { id: req.params.id, workspace_id: req.workspace.id } });
      if (!post) return res.status(404).json({ error: 'not found' });
      post.status = 'rejected';
      await post.save();
      res.json({ ok: true, post: serialize(post) });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/posts/:id/publish', requireAuth, async (req, res) => {
    try {
      const post = await models.Post.findOne({ where: { id: req.params.id, workspace_id: req.workspace.id } });
      if (!post) return res.status(404).json({ error: 'not found' });
      post.status = 'approved';
      post.scheduled_at = new Date();
      await post.save();
      await services.publishPost(post, models);
      res.json({ ok: true, post: serialize(post) });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // ——— 小紅書發佈包 ———
  app.get('/api/posts/:id/package', requireAuth, async (req, res) => {
    try {
      const post = await models.Post.findOne({ where: { id: req.params.id, workspace_id: req.workspace.id } });
      if (!post) return res.status(404).json({ error: 'not found' });
      const images = JSON.parse(post.image_paths || '[]').map((rel) => path.join(__dirname, '..', 'public', rel));
      const pkg = await services.xhs.preparePackage({ post, imageFiles: images });
      res.json({ ok: true, package: pkg, guide: services.xhs.getManualGuide() });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // ——— 手動觸發排程（測試）———
  app.post('/api/scheduler/run', requireAuth, async (req, res) => {
    try {
      await services.tick(models);
      res.json({ ok: true });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // ——— 付款（Stripe Checkout）———
  app.post('/api/billing/checkout', requireAuth, async (req, res) => {
    try {
      const plan = String((req.body && req.body.plan) || '').trim();
      if (!billing.PLANS[plan]) return res.status(400).json({ error: '無效計劃' });
      const baseUrl = require('./config').publicBaseUrl || `${req.protocol}://${req.get('host')}`;
      const session = await billing.createCheckout({ workspace: req.workspace, plan, baseUrl });
      res.json({ ok: true, url: session.url });
    } catch (e) {
      res.status(e.code === 'NO_STRIPE' ? 400 : 500).json({ error: e.message });
    }
  });

  app.get('/payment/success', (req, res) => {
    res.type('html').send(successHtml(require('./config').productName));
  });
  app.get('/payment/cancel', (req, res) => {
    res.type('html').send(cancelHtml(require('./config').productName));
  });

  // Stripe webhook（設定 STRIPE_WEBHOOK_SECRET 先會驗簽名）
  app.post('/webhooks/stripe', async (req, res) => {
    try {
      const secret = require('./config').stripeWebhookSecret;
      if (secret && !billing.verifySignature(req.rawBody, req.headers['stripe-signature'], secret)) {
        console.warn('[cp] Stripe webhook 簽名驗證失敗');
        return res.status(400).json({ error: 'Invalid signature' });
      }
      const event = req.body || {};
      const type = event.type;
      if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded') {
        const session = (event.data && event.data.object) || {};
        const meta = session.metadata || {};
        const wsId = Number(meta.workspace_id || String(session.client_reference_id || '').replace('ws-', ''));
        const plan = meta.plan;
        const ws = wsId ? await models.Workspace.findByPk(wsId) : null;
        if (ws && billing.PLANS[plan]) {
          ws.plan = plan;
          ws.quota_limit = billing.PLANS[plan].quota_limit;
          ws.quota_used = 0;
          ws.quota_month = billing.currentMonth();
          await ws.save();
          console.log(`💳 [cp] 付款成功：workspace #${ws.id} → ${plan}`);
        } else {
          console.warn('[cp] Stripe webhook：搵唔到 workspace 或計劃無效', session.client_reference_id, plan);
        }
      }
      res.json({ received: true });
    } catch (err) {
      console.error('[cp] stripe webhook error:', err);
      res.status(500).json({ error: err.message });
    }
  });
}

module.exports = { register };