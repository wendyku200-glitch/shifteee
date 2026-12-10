// ============================================================
// content/copy.js — 文案生成（標題 + 正文 + hashtag + CTA）
//
// 生成小紅書（廣東話/書面語）同 Instagram（英文）兩款文案。
// 若 LLM 已設定，用 LLM；否則用內建模板（離線，保證出到嘢）。
// ============================================================
'use strict';

const llm = require('./llm');

function joinTags(raw) {
  return String(raw || '')
    .split(/[,，#]/)
    .map((s) => s.trim().replace(/^#/, ''))
    .filter(Boolean);
}

function hashtagString(list, platform) {
  const prefix = platform === 'instagram' ? '#' : '#';
  return list.map((t) => `${prefix}${t}`).join(' ');
}

// —— 離線模板生成 ——
function offlineCopy({ platform, topic, hook, brand }) {
  const name = brand.brand_name || brand.name || '我的品牌';
  const product = brand.product_description || '我哋嘅網上服務';

  const hookText = (hook && hook.text) || hook || `${topic}原來咁簡單`;

  if (platform === 'instagram') {
    const tags = joinTags(brand.default_hashtags || 'automation,socialmedia,growth,business,startup,contentmarketing');
    return {
      title: hookText,
      body:
        `${hookText}\n\n` +
        `Meet ${name}${product ? ' — ' + product : ''}.\n\n` +
        `✅ Simple to start\n✅ Saves time every day\n✅ Built for ${brand.target_audience || 'growing teams'}\n\n` +
        `👉 Tap the link in bio to get started.`,
      hashtags: hashtagString(tags, 'instagram'),
      cta: 'Tap the link in bio →'
    };
  }

  // 小紅書（書面語偏廣東話 / 繁中）
  const tags = joinTags(brand.default_hashtags || '效率,數碼轉型,創業,管理工具,香港,增長');
  return {
    title: hookText,
    body:
      `${hookText}\n\n` +
      `今日分享 ${name}${product ? ' —— ' + product : ''}。\n\n` +
      `重點：\n` +
      `▪️ 簡單易用，即開即用\n` +
      `▪️ 幫你慳時間、少出錯\n` +
      `▪️ 隨時隨地都用到\n\n` +
      `啱用嘅話記得收藏，慢慢睇～`,
    hashtags: hashtagString(tags, 'xiaohongshu'),
    cta: '想了解更多？去主頁 or DM 攞資料 👇'
  };
}

// —— 主入口 ——
async function generateCopy({ platform = 'both', topic = '排班', hook = null, brand = {} }) {
  const platforms = platform === 'both' ? ['xiaohongshu', 'instagram'] : [platform];
  const result = {};

  for (const p of platforms) {
    let copy = null;
    if (llm.isConfigured()) {
      try {
        const data = await llm.completeJson({
          system: '你係社交媒體寫手，擅長寫高互動貼文。只回傳 JSON，唔好加 markdown。',
          prompt: `為品牌「${brand.brand_name || '我的品牌'}」喺平台「${p}」圍繞主題「${topic}」寫一篇貼文。\n` +
            `產品：${brand.product_description || '我哋嘅網上服務'}\n` +
            `語氣：${brand.tone || '親切、直接、實用'}\n` +
            `Hook（開頭必須用或圍繞佢）：${(hook && hook.text) || ''}\n` +
            `回傳格式（JSON）：{"title":"...","body":"...","hashtags":"#xx #yy","cta":"..."}\n` +
            (p === 'instagram' ? '英文。' : '書面語偏廣東話。')
        });
        if (data && data.title && data.body) copy = data;
      } catch (e) {
        console.error('[copy] LLM 生成失敗，回退模板:', e.message);
      }
    }
    if (!copy) copy = offlineCopy({ platform: p, topic, hook, brand });
    result[p] = { platform: p, ...copy };
  }

  return result;
}

module.exports = { generateCopy, joinTags, hashtagString, offlineCopy };