// content-platform/src/config.js — 集中讀取環境變數
'use strict';

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

module.exports = {
  port: Number(process.env.CONTENT_PORT || process.env.PORT || 3100),
  sessionSecret: process.env.SESSION_SECRET || 'dev-secret-change-me-in-production',
  dbPath: process.env.CONTENT_DB_PATH || path.join(__dirname, '..', 'data.sqlite'),
  publicBaseUrl: (process.env.CONTENT_PUBLIC_BASE_URL || process.env.PUBLIC_BASE_URL || '').replace(/\/$/, ''),
  cookieName: 'cp_session',
  productName: process.env.PRODUCT_NAME || 'dingify',
  productTagline: process.env.PRODUCT_TAGLINE || 'AI 幫你自動分析熱門 Hook、生成文案、統一設計，再排程發佈到小紅書 + Instagram',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || ''
};