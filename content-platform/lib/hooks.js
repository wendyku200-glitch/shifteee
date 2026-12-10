// ============================================================
// content/hooks.js — 熱門 Hook 分析
//
// 做法：內建「Hook 公式庫」（小紅書 + IG 高互動公式）做基線，
// 若 LLM 已設定，會叫 LLM 因應 topic / 品牌 / 平台生成更多候選並綜合返回。
// ============================================================
'use strict';

const llm = require('./llm');

// —— 內建熱門 Hook 公式庫 ——
// 每個 template 用 {topic}、{brand}、{audience} 佔位符
const HOOK_LIBRARY = [
  // 小紅書（香港市場常用寫法）
  {
    platform: 'xiaohongshu', category: 'number', formula: '數字+結果',
    template: '{topic}原來咁簡單：3個步驟搞掂',
    example: '排班原來咁簡單：3 個步驟搞掂，老闆員工都唔使煩',
    engagement_hint: '具體數字提升點擊'
  },
  {
    platform: 'xiaohongshu', category: 'pain-point', formula: '反面痛點',
    template: '仲人手用 Excel 做{topic}？你已經輸咗',
    example: '仲人手用 Excel 排班？你已經輸咗',
    engagement_hint: '刺激痛點引起共鳴'
  },
  {
    platform: 'xiaohongshu', category: 'howto', formula: '懶人包/教學',
    template: '【懶人包】{topic}新手指南，一次講清',
    example: '【懶人包】請假管理新手指南，一次講清',
    engagement_hint: '收藏率高，利於被推薦'
  },
  {
    platform: 'xiaohongshu', category: 'social-proof', formula: '真實案例',
    template: '用咗{brand}一個月，我哋{topic}慳返好多時間',
    example: '用咗 ShiftE+ 一個月，我哋排班慳返 80% 時間',
    engagement_hint: '具象結果建立信任'
  },
  {
    platform: 'xiaohongshu', category: 'curiosity', formula: '反直覺',
    template: '原來{topic}最常見嘅錯誤係⋯⋯',
    example: '原來排班最常見嘅錯誤係⋯⋯',
    engagement_hint: '好奇缺口留住讀者'
  },
  {
    platform: 'xiaohongshu', category: 'list', formula: '清單體',
    template: '{audience}必看！{topic}嘅5個必知重點',
    example: '中小企老闆必看！排班嘅 5 個必知重點',
    engagement_hint: '清單易掃讀、易收藏'
  },
  // Instagram
  {
    platform: 'instagram', category: 'number', formula: '數字+結果',
    template: '{number} steps to fix your {topic} today',
    example: '3 steps to fix your staff scheduling today',
    engagement_hint: '數字明確、swipe 率高'
  },
  {
    platform: 'instagram', category: 'pain-point', formula: '痛點提問',
    template: 'Still doing {topic} in Excel? Stop.',
    example: 'Still doing staff scheduling in Excel? Stop.',
    engagement_hint: '直接、有衝擊力'
  },
  {
    platform: 'instagram', category: 'social-proof', formula: '前後對比',
    template: 'Before {brand} vs After {brand}',
    example: 'Before ShiftE+ vs After ShiftE+: staff leave tracking',
    engagement_hint: '視覺對比強烈'
  },
  {
    platform: 'instagram', category: 'howto', formula: '快速秘訣',
    template: 'How to automate {topic} in 10 minutes',
    example: 'How to automate your roster in 10 minutes',
    engagement_hint: '實用性高、易分享'
  },
  {
    platform: 'instagram', category: 'curiosity', formula: '常見誤解',
    template: 'The #1 mistake businesses make with {topic}',
    example: 'The #1 mistake businesses make with staff scheduling',
    engagement_hint: '好奇誘因高'
  },
  {
    platform: 'instagram', category: 'cta', formula: '直接行動',
    template: 'Save this if you manage {topic}',
    example: 'Save this if you manage a team roster',
    engagement_hint: '提高 save / reach'
  }
];

function libraryFor(platform) {
  return HOOK_LIBRARY.filter((h) => h.platform === platform || h.platform === 'both' || platform === 'both');
}

// 用品牌/主題替換 template 佔位符
function fill(template, ctx = {}) {
  const t = String(template || '');
  return t
    .replace(/\{brand\/topic\}/g, ctx.topic || '排班')
    .replace(/\{topic\}/g, ctx.topic || '排班')
    .replace(/\{brand\}/g, ctx.brand || '我的品牌')
    .replace(/\{audience\}/g, ctx.audience || '中小企老闆')
    .replace(/\{number\}/g, ctx.number || '3')
    .replace(/\s+/g, ' ')
    .trim();
}

// —— 主入口：分析/生成熱門 Hook 候選 ——
// 回傳：{ source: 'library'|'llm'|'hybrid', hooks: [{ platform, category, formula, text, source }] }
async function analyzeHooks({ platform = 'both', topic = '排班', brand = {}, count = 6 } = {}) {
  const ctx = {
    topic,
    brand: brand.brand_name || '我的品牌',
    audience: brand.target_audience || '中小企老闆'
  };

  const base = libraryFor(platform).slice(0, 12).map((h) => ({
    platform: h.platform,
    category: h.category,
    formula: h.formula,
    text: fill(h.template, ctx),
    example: fill(h.example || h.template, ctx),
    engagement_hint: h.engagement_hint,
    source: 'library'
  }));

  // 若有 LLM，額外生成並標註來源
  let llmHooks = [];
  if (llm.isConfigured()) {
    try {
      const data = await llm.completeJson({
        system: '你係社交媒體內容策略專家，專注小紅書同 Instagram 高互動 Hook（開頭第一句）。只回傳 JSON。',
        prompt: `請為以下品牌喺「${platform}」平台，圍繞主題「${topic}」生成 ${count} 條高互動 Hook。\n` +
          `品牌：${ctx.brand}\n目標客：${ctx.audience}\n產品：${brand.product_description || '網上軟體服務'}\n` +
          `模仿最有效嘅公式：數字+結果、痛點、反直覺、清單、社會證明、直接行動。\n` +
          `回傳格式（JSON）：{"hooks":[{"category":"...","text":"..."}]}`
      });
      llmHooks = ((data && data.hooks) || []).map((h) => ({
        platform,
        category: h.category || 'llm',
        formula: 'AI',
        text: String(h.text || '').trim(),
        example: '',
        engagement_hint: '',
        source: 'llm'
      })).filter((h) => h.text);
    } catch (e) {
      console.error('[hooks] LLM 生成失敗，回退內建庫:', e.message);
    }
  }

  const merged = [...llmHooks, ...base];
  // 去重（以 text 為準），再截取 count
  const seen = new Set();
  const out = [];
  for (const h of merged) {
    const k = h.text.trim().toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(h);
    if (out.length >= count) break;
  }
  return { source: llmHooks.length ? 'hybrid' : 'library', hooks: out };
}

module.exports = { HOOK_LIBRARY, libraryFor, fill, analyzeHooks };