// ============================================================
// content-platform/server.js — 獨立入口（同 ShiftE+ 完全分開）
//
// 執行：node server.js  （預設 port 3100）
// 可用 PM2 獨立起：pm2 start server.js --name content-platform
// ============================================================
'use strict';

const path = require('path');
const fs = require('fs');
const express = require('express');
const config = require('./src/config');
const { sequelize } = require('./src/db');
const { defineModels } = require('./src/models');
const services = require('./src/services');
const routes = require('./src/routes');

const models = defineModels(sequelize);

const publicDir = path.join(__dirname, 'public');
fs.mkdirSync(path.join(publicDir, 'generated'), { recursive: true });

const app = express();
app.use(express.json({
  // 保留 raw body，等 Stripe webhook 可以驗證簽名
  verify: (req, res, buf) => { req.rawBody = buf; }
}));
app.use(express.static(publicDir));

routes.register(app, models, services);

async function start() {
  await sequelize.sync();
  console.log('✅ 內容平台資料庫已同步');

  await services.seedGlobalHooks(models);
  services.startScheduler(models);

  app.listen(config.port, () => {
    console.log(`✅ 內容平台（多租戶 SaaS）已啟動： http://localhost:${config.port}`);
  });
}

process.on('SIGINT', () => { services.stopScheduler(); process.exit(0); });
process.on('SIGTERM', () => { services.stopScheduler(); process.exit(0); });

start().catch((e) => {
  console.error('❌ startup error:', e);
  process.exit(1);
});