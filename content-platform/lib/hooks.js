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
  // ============ 小紅書（香港/中文市場）============
  { platform: 'xiaohongshu', category: 'number', formula: '數字+結果', template: '{topic}原來咁簡單：3個步驟搞掂', example: '排班原來咁簡單：3 個步驟搞掂', engagement_hint: '具體數字提升點擊' },
  { platform: 'xiaohongshu', category: 'pain-point', formula: '反面痛點', template: '仲人手用 Excel 做{topic}？你已經輸咗', example: '仲人手用 Excel 排班？你已經輸咗', engagement_hint: '刺激痛點引起共鳴' },
  { platform: 'xiaohongshu', category: 'howto', formula: '懶人包/教學', template: '【懶人包】{topic}新手指南，一次講清', example: '【懶人包】請假管理新手指南', engagement_hint: '收藏率高，利被推薦' },
  { platform: 'xiaohongshu', category: 'social-proof', formula: '真實案例', template: '用咗{brand}一個月，我哋{topic}慳返好多時間', example: '用咗 ShiftE+ 一個月，排班慳返 80% 時間', engagement_hint: '具象結果建立信任' },
  { platform: 'xiaohongshu', category: 'curiosity', formula: '反直覺', template: '原來{topic}最常見嘅錯誤係⋯⋯', example: '原來排班最常見嘅錯誤係⋯⋯', engagement_hint: '好奇缺口留住讀者' },
  { platform: 'xiaohongshu', category: 'list', formula: '清單體', template: '{audience}必看！{topic}嘅5個必知重點', example: '中小企老闆必看！排班嘅 5 個必知重點', engagement_hint: '清單易掃讀、易收藏' },
  { platform: 'xiaohongshu', category: 'suspense', formula: '懸念製造', template: '【揭秘】{topic}點解咁多人做錯？', example: '【揭秘】排班點解咁多人做錯？', engagement_hint: '懸念誘導讀落去' },
  { platform: 'xiaohongshu', category: 'hotspot', formula: '熱點借勢', template: '{topic}又上熱搜？關鍵其實係呢樣', example: '排班話題又火？關鍵其實係呢樣', engagement_hint: '蹭熱點提升曝光' },
  { platform: 'xiaohongshu', category: 'knowledge', formula: '知識乾貨', template: '{topic}新手必學：最易忽略嘅細節', example: '排班新手必學：最易忽略嘅細節', engagement_hint: '實用乾貨價值感高' },
  { platform: 'xiaohongshu', category: 'reversal', formula: '情感反轉', template: '我原來一直誤解咗{topic}⋯⋯真相係', example: '我原來一直誤解咗排班⋯⋯真相係', engagement_hint: '反差製造驚喜' },
  { platform: 'xiaohongshu', category: 'emotion', formula: '情感共鳴', template: '搞{topic}搞到懷疑人生？你唔係一個人', example: '搞排班搞到懷疑人生？你唔係一個人', engagement_hint: '共鳴高、留言多' },
  { platform: 'xiaohongshu', category: 'challenge', formula: '互動挑戰', template: '【30天挑戰】用{topic}徹底改變自己', example: '【30天挑戰】用排班徹底改變自己', engagement_hint: '挑戰誘導參與' },
  { platform: 'xiaohongshu', category: 'giveaway', formula: '福利贈送', template: '限時福利：同你分享{topic}嘅實用清單', example: '限時福利：同你分享排班嘅實用清單', engagement_hint: '利益誘因吸引' },
  { platform: 'xiaohongshu', category: 'qa', formula: '問答解惑', template: '成日有人問：{topic}到底點開始？', example: '成日有人問：排班到底點開始？', engagement_hint: '對應搜尋意圖' },
  { platform: 'xiaohongshu', category: 'comparison', formula: '前後對比', template: '{topic}舊做法 vs 新做法，差距大到嚇親', example: '排班舊做法 vs 新做法，差距大到嚇親', engagement_hint: '對比視覺衝擊強' },
  { platform: 'xiaohongshu', category: 'authority', formula: '經驗權威', template: '做咗{topic}幾年，呢3樣最實用', example: '做咗排班幾年，呢 3 樣最實用', engagement_hint: '經驗建立專業' },
  { platform: 'xiaohongshu', category: 'ranking', formula: '盤點推薦', template: '2025 最值得試嘅{topic}，一次睇晒', example: '2025 最值得試嘅排班工具，一次睇晒', engagement_hint: '盤點易被收藏' },
  { platform: 'xiaohongshu', category: 'avoid', formula: '避坑提醒', template: '{topic}最常見嘅坑，我幫你避咗', example: '排班最常見嘅坑，我幫你避咗', engagement_hint: '避坑型高轉化' },
  { platform: 'xiaohongshu', category: 'cta', formula: '行動呼籲', template: '記低呢篇，下次{topic}一定用到', example: '記低呢篇，下次排班一定用到', engagement_hint: '提升收藏' },

  // ============ Instagram ============
  { platform: 'instagram', category: 'number', formula: '數字+結果', template: '{number} steps to fix your {topic} today', example: '3 steps to fix your staff scheduling today', engagement_hint: '數字明確、swipe 率高' },
  { platform: 'instagram', category: 'pain-point', formula: '痛點提問', template: 'Still doing {topic} in Excel? Stop.', example: 'Still doing staff scheduling in Excel? Stop.', engagement_hint: '直接、有衝擊力' },
  { platform: 'instagram', category: 'social-proof', formula: '前後對比', template: 'Before {brand} vs After {brand}', example: 'Before ShiftE+ vs After ShiftE+', engagement_hint: '視覺對比強烈' },
  { platform: 'instagram', category: 'howto', formula: '快速秘訣', template: 'How to automate {topic} in 10 minutes', example: 'How to automate your roster in 10 minutes', engagement_hint: '實用性高、易分享' },
  { platform: 'instagram', category: 'curiosity', formula: '常見誤解', template: 'The #1 mistake businesses make with {topic}', example: 'The #1 mistake businesses make with staff scheduling', engagement_hint: '好奇誘因高' },
  { platform: 'instagram', category: 'cta', formula: '直接行動', template: 'Save this if you manage {topic}', example: 'Save this if you manage a team roster', engagement_hint: '提高 save / reach' },
  { platform: 'instagram', category: 'stop', formula: 'Stop doing', template: 'Stop doing {topic} like this (do this instead)', example: 'Stop doing your roster like this', engagement_hint: '制止式開場，眼球停留久' },
  { platform: 'instagram', category: 'nobody', formula: 'Nobody talks about', template: 'Nobody talks about this {topic} truth', example: 'Nobody talks about this scheduling truth', engagement_hint: '揭秘感強' },
  { platform: 'instagram', category: 'mistakes', formula: '錯誤清單', template: '{number} {topic} mistakes that cost you growth', example: '3 scheduling mistakes that cost you growth', engagement_hint: '錯誤型引人自省' },
  { platform: 'instagram', category: 'pov', formula: 'POV', template: 'POV: you finally nailed your {topic}', example: 'POV: you finally nailed your roster', engagement_hint: 'POV 有代入感' },
  { platform: 'instagram', category: 'unpopular', formula: 'Unpopular opinion', template: 'Unpopular opinion: {topic} is easier than you think', example: 'Unpopular opinion: scheduling is easier than you think', engagement_hint: '反主流引爆討論' },
  { platform: 'instagram', category: 'wish', formula: 'I wish I knew', template: 'I wish I knew this about {topic} sooner', example: 'I wish I knew this about scheduling sooner', engagement_hint: '後悔式共鳴' },
  { platform: 'instagram', category: 'myth', formula: '破除迷思', template: 'The biggest {topic} myth, debunked', example: 'The biggest scheduling myth, debunked', engagement_hint: '破除迷思吸睛' },
  { platform: 'instagram', category: 'howto-step', formula: '逐個步驟', template: 'How to {topic} — the exact step-by-step', example: 'How to automate your roster — step-by-step', engagement_hint: '步驟式利收藏' },
  { platform: 'instagram', category: 'result', formula: '成果展示', template: 'How I got results with {topic} in 30 days', example: 'How I got results with scheduling in 30 days', engagement_hint: '成果建立信任' },
  { platform: 'instagram', category: 'quicktip', formula: '快速貼士', template: '1 quick {topic} tip that changes everything', example: '1 quick scheduling tip that changes everything', engagement_hint: '快準狠' },
  { platform: 'instagram', category: 'challenge', formula: '挑戰', template: 'The {topic} challenge: try it for 7 days', example: 'The scheduling challenge: try it for 7 days', engagement_hint: '挑戰誘導參與' }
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

  const base = libraryFor(platform).slice(0, 50).map((h) => ({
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