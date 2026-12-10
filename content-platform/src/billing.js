// ============================================================
// content-platform/src/billing.js — Stripe 付款（raw REST API，無 SDK）
//
// 同 ShiftE+ 一樣用 api.stripe.com 嘅 REST API + HMAC 簽名驗證。
// mode=payment（每月一筆），成功後 webhook 會升 plan + 重設配額。
// ============================================================
'use strict';

const crypto = require('crypto');
const config = require('./config');

const PLANS = {
  pro: { amount: 29900, currency: 'HKD', label: 'Pro', quota_limit: 999999 },
  agency: { amount: 59900, currency: 'HKD', label: 'Agency', quota_limit: 999999 }
};

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function isConfigured() {
  return Boolean(config.stripeSecretKey);
}

async function createCheckout({ workspace, plan, baseUrl }) {
  const key = config.stripeSecretKey;
  if (!key) {
    const e = new Error('STRIPE_SECRET_KEY 未設定，付款尚未開通');
    e.code = 'NO_STRIPE';
    throw e;
  }
  const p = PLANS[plan];
  if (!p) throw new Error('無效計劃');

  const params = new URLSearchParams();
  params.set('mode', 'payment');
  params.set('success_url', `${baseUrl}/payment/success?ws=${workspace.id}&session={CHECKOUT_SESSION_ID}`);
  params.set('cancel_url', `${baseUrl}/payment/cancel?ws=${workspace.id}`);
  params.set('client_reference_id', `ws-${workspace.id}`);
  params.set('metadata[workspace_id]', String(workspace.id));
  params.set('metadata[plan]', plan);
  params.set('line_items[0][quantity]', '1');
  params.set('line_items[0][price_data][currency]', p.currency.toLowerCase());
  params.set('line_items[0][price_data][unit_amount]', String(p.amount));
  params.set('line_items[0][price_data][product_data][name]', `${config.productName} - ${p.label}`);
  params.set('line_items[0][price_data][product_data][description]', '社交內容平台（每月）');

  const resp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString()
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error((data && data.error && data.error.message) || 'Stripe session creation failed');
  }
  return data;
}

// 驗證 Stripe-Signature（HMAC-SHA256 over "<t>.<rawBody>"）
function verifySignature(rawBody, sigHeader, secret) {
  if (!secret) return true; // 未設定 secret = dev 模式，直接接受
  if (!rawBody || !sigHeader) return false;

  const parts = {};
  for (const chunk of String(sigHeader).split(',')) {
    const i = chunk.indexOf('=');
    if (i < 0) continue;
    parts[chunk.slice(0, i).trim()] = chunk.slice(i + 1).trim();
  }

  const ts = String(parts.t || '');
  const tsNum = Number(ts);
  if (!tsNum || Math.abs(Date.now() / 1000 - tsNum) > 300) return false; // 5 分鐘容忍

  const expected = crypto.createHmac('sha256', secret).update(`${ts}.`).update(rawBody).digest('hex');
  const sig = (parts.v1 || '').split(',').map((s) => s.trim()).find((s) => s.length === 64);
  if (!sig) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'));
  } catch (e) {
    return false;
  }
}

module.exports = { PLANS, currentMonth, isConfigured, createCheckout, verifySignature };