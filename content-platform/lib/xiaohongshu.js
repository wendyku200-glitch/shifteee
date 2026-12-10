// ============================================================
// content/xiaohongshu.js — 小紅書「半自動發佈包」
//
// 坦白講：小紅書（RED）官方冇公開嘅發佈 API，第三方工具多數靠
// 授權/模擬，唔穩定又易封號。因此本模組做法係：
//   - 由系統生成好「圖 + 完整文案 + 發佈指引」
//   - 你喺小紅書 App / 網頁版一鍵貼上即發（或排期 app 內草稿）
// 你亦可視乎需要接 新榜/零一 等合規第三方發佈工具。
// ============================================================
'use strict';

const fs = require('fs');
const path = require('path');

function captionFor(post) {
  const parts = [];
  if (post.title) parts.push(post.title);
  if (post.body) parts.push(post.body);
  if (post.cta) parts.push(post.cta);
  if (post.hashtags) parts.push(post.hashtags);
  return parts.join('\n\n');
}

function guideText() {
  return [
    '【小紅書發佈指引】',
    '1. 開啟小紅書 App → 底部「＋」發佈。',
    '2. 上傳 images/ 資料夾內嘅圖片（第一張做封面）。',
    '3. 將 caption.txt 內嘅文案貼入正文。',
    '4. 揀封面、加話題（hashtag 已附喺文稿尾）。',
    '5. 可揀「定時發布」喺 app 內自選時間（配合你排程）。',
    '6. 發佈後，建議回覆首波留言提升互動（平台會加權）。'
  ].join('\n');
}

// 預備發佈包：複製圖片 + 生成 caption.txt
async function preparePackage({ post, imageFiles = [], outDir }) {
  const dir = outDir || path.join(__dirname, '..', 'public', 'generated', `xhs-post-${post.id || Date.now()}`);
  fs.mkdirSync(dir, { recursive: true });

  const copies = [];
  for (const f of imageFiles) {
    if (f && fs.existsSync(f)) {
      const dest = path.join(dir, path.basename(f));
      fs.copyFileSync(f, dest);
      copies.push(dest);
    }
  }

  const captionFile = path.join(dir, 'caption.txt');
  fs.writeFileSync(captionFile, captionFor(post) + '\n\n\n' + guideText(), 'utf8');

  return { dir, images: copies, captionFile };
}

function getManualGuide() {
  return {
    note: '小紅書冇官方公開 API，本系統提供「一鍵發佈包」做半自動。',
    steps: guideText().split('\n'),
    thirdParty: '如要大規模自動化，可考慮接 新榜/零一裂變 等合規第三方發佈工具。'
  };
}

module.exports = { captionFor, guideText, preparePackage, getManualGuide };