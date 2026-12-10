// ============================================================
// content/llm.js — LLM abstraction layer
//
// 離線（offline）預設，無需任何 API key 即可用內建模板生成。
// 填咗 env 就會自動升級到真實模型：
//   LLM_PROVIDER=openai|anthropic|gemini
//   LLM_API_KEY=...
//   LLM_MODEL=...   (選填，會用 provider 預設)
//
// 用法：
//   const llm = require('./llm');
//   llm.isConfigured()            // boolean
//   await llm.complete({ system, prompt, json, maxTokens })
//   若未設定會 throw error.code === 'NO_LLM'，caller 可 fallback 模板
// ============================================================
'use strict';

function provider() {
  return String(process.env.LLM_PROVIDER || 'offline').toLowerCase();
}

function isConfigured() {
  const p = provider();
  if (p === 'offline' || p === 'none' || p === 'mock' || p === '') return false;
  return Boolean(process.env.LLM_API_KEY);
}

function defaultModel() {
  switch (provider()) {
    case 'anthropic': return 'claude-3-5-haiku-latest';
    case 'gemini': return 'gemini-1.5-flash';
    case 'openai':
    default: return 'gpt-4o-mini';
  }
}

function model() {
  return process.env.LLM_MODEL || defaultModel();
}

async function chatOpenAI({ system, prompt, json, maxTokens }) {
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.LLM_API_KEY}`
    },
    body: JSON.stringify({
      model: model(),
      temperature: 0.8,
      max_tokens: maxTokens,
      ...(json ? { response_format: { type: 'json_object' } } : {}),
      messages: [
        ...(system ? [{ role: 'system', content: system }] : []),
        { role: 'user', content: prompt }
      ]
    })
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error((data && data.error && data.error.message) || `OpenAI ${resp.status}`);
  return (data.choices && data.choices[0] && data.choices[0].message.content) || '';
}

async function chatAnthropic({ system, prompt, maxTokens }) {
  const resp = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.LLM_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: model(),
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error((data && data.error && data.error.message) || `Anthropic ${resp.status}`);
  return (data.content || []).map((b) => b.text || '').join('').trim();
}

async function chatGemini({ system, prompt, json, maxTokens }) {
  const modelName = model();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(process.env.LLM_API_KEY)}`;
  const parts = [];
  if (system) parts.push({ text: system });
  parts.push({ text: prompt });
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: maxTokens,
        ...(json ? { responseMimeType: 'application/json' } : {})
      }
    })
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error((data && data.error && data.error.message) || `Gemini ${resp.status}`);
  const partsOut = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
  return (partsOut || []).map((p) => p.text || '').join('').trim();
}

// 統一介面。未設定 → throw { code:'NO_LLM' }
async function complete({ system = '', prompt = '', json = false, maxTokens = 1200 } = {}) {
  if (!isConfigured()) {
    const err = new Error('LLM 未設定（LLM_PROVIDER/LLM_API_KEY），使用離線模板');
    err.code = 'NO_LLM';
    throw err;
  }
  switch (provider()) {
    case 'anthropic': return chatAnthropic({ system, prompt, json, maxTokens });
    case 'gemini': return chatGemini({ system, prompt, json, maxTokens });
    case 'openai':
    default: return chatOpenAI({ system, prompt, json, maxTokens });
  }
}

// 嘗試解析 JSON；失敗回傳 null（caller 自行 fallback）
async function completeJson(args = {}) {
  const raw = await complete({ ...args, json: true });
  const text = String(raw || '').trim();
  // 去掉可能的 markdown code fence
  const cleaned = text.replace(/^```(json)?/i, '').replace(/```$/,'').trim();
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    // 試抽出首個 {...} 區塊
    const m = cleaned.match(/\{[\s\S]*\}/);
    if (m) {
      try { return JSON.parse(m[0]); } catch (e2) { return null; }
    }
    return null;
  }
}

module.exports = { provider, isConfigured, model, complete, completeJson };