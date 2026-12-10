// ============================================================
// content-platform/src/views.js — Landing + 多租戶 Dashboard
// ============================================================
'use strict';

const config = require('./config');

const LANDING_CSS = `
  :root{--brand:#0d9488;--brand2:#16a34a;--ink:#0f172a;--muted:#64748b;--bg:#ffffff;--card:#ffffff;--line:#eef2f1;--accent:#ffe082}
  *{box-sizing:border-box}
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Helvetica Neue","PingFang HK","Microsoft JhengHei",sans-serif;background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased;line-height:1.6}
  .hero{position:relative;overflow:hidden;background:linear-gradient(135deg,#0b7a6f,#14b8a6 55%,#22c55e);color:#fff;padding:96px 22px 88px;text-align:center}
  .hero::before{content:"";position:absolute;inset:0;background:radial-gradient(600px 400px at 20% 20%,rgba(255,255,255,.14),transparent 60%),radial-gradient(500px 500px at 85% 10%,rgba(255,255,255,.10),transparent 55%);pointer-events:none}
  .hero h1{font-size:clamp(34px,6vw,60px);font-weight:800;letter-spacing:-1px;line-height:1.08;margin:0 0 16px}
  .hero p{font-size:clamp(16px,2.4vw,20px);opacity:.95;max-width:680px;margin:0 auto;line-height:1.6}
  .hero .cta{display:inline-block;margin-top:32px;background:#fff;color:#0b7a6f;font-weight:700;padding:15px 32px;border-radius:999px;text-decoration:none;font-size:17px;box-shadow:0 8px 24px rgba(0,0,0,.16);transition:transform .15s}
  .hero .cta:hover{transform:translateY(-2px)}
  .nav{display:inline-flex;gap:6px;margin-top:34px;background:rgba(255,255,255,.12);padding:6px;border-radius:999px;backdrop-filter:blur(8px)}
  .nav a{color:#fff;text-decoration:none;font-size:14px;padding:8px 16px;border-radius:999px;opacity:.92}
  .nav a:hover{background:rgba(255,255,255,.16)}
  .wrap{max-width:1120px;margin:0 auto;padding:0 20px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px}
  .feat{background:var(--card);border-radius:20px;padding:28px;box-shadow:0 1px 2px rgba(16,24,40,.04),0 8px 24px rgba(16,24,40,.06);transition:transform .15s,box-shadow .15s}
  .feat:hover{transform:translateY(-4px);box-shadow:0 12px 32px rgba(16,24,40,.10)}
  .feat h3{margin:0 0 10px;font-size:18px}
  .feat p{margin:0;color:var(--muted);font-size:14px}
  .sec{padding:88px 20px}
  .sec.alt{background:#f8fafc}
  .sec h2{text-align:center;font-size:clamp(26px,4vw,38px);font-weight:800;letter-spacing:-.5px;margin:0 0 10px}
  .sec .sub{text-align:center;color:var(--muted);margin:0 0 44px;font-size:16px}
  .steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px}
  .step{background:var(--card);border-radius:20px;padding:32px;text-align:center;box-shadow:0 1px 2px rgba(16,24,40,.04),0 8px 24px rgba(16,24,40,.06)}
  .step .n{display:inline-grid;place-items:center;width:56px;height:56px;line-height:56px;font-size:24px;font-weight:800;color:#fff;border-radius:50%;background:linear-gradient(135deg,var(--brand),var(--brand2));margin-bottom:12px}
  .step h3{margin:10px 0 8px;font-size:18px}
  .step p{margin:0;color:var(--muted);font-size:14px}
  .pricing{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:22px;max-width:980px;margin:0 auto}
  .plan{background:var(--card);border-radius:22px;padding:30px;box-shadow:0 1px 2px rgba(16,24,40,.04),0 10px 30px rgba(16,24,40,.08);display:flex;flex-direction:column;position:relative}
  .plan.pop{border:2px solid transparent;background:linear-gradient(#fff,#fff) padding-box,linear-gradient(135deg,var(--brand),var(--brand2)) border-box;box-shadow:0 16px 40px rgba(13,148,136,.18)}
  .plan .name{font-size:14px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.5px}
  .plan .price{font-size:42px;font-weight:800;letter-spacing:-1px;margin:14px 0 2px}
  .plan .price span{font-size:15px;font-weight:500;color:var(--muted)}
  .plan ul{list-style:none;padding:0;margin:22px 0 0;flex:1}
  .plan li{padding:9px 0;font-size:14px;border-bottom:1px solid var(--line)}
  .plan li:last-child{border-bottom:none}
  .plan button{margin-top:22px;padding:13px;border-radius:999px;border:none;cursor:pointer;font-size:15px;font-weight:700}
  .plan button.main{background:linear-gradient(135deg,var(--brand),var(--brand2));color:#fff;box-shadow:0 6px 16px rgba(13,148,136,.28)}
  .plan button.soon{background:#f1f5f9;color:#94a3b8;cursor:default}
  .badge{position:absolute;top:-13px;left:50%;transform:translateX(-50%);background:linear-gradient(135deg,var(--brand),var(--brand2));color:#fff;font-size:11px;font-weight:700;padding:5px 14px;border-radius:999px;letter-spacing:.4px}
  .faq{max-width:760px;margin:0 auto}
  .faq .q{background:var(--card);border-radius:14px;padding:18px 22px;margin-bottom:12px;box-shadow:0 1px 2px rgba(16,24,40,.04)}
  .faq .q b{display:block;font-size:15px;margin-bottom:6px}
  .faq .q p{margin:0;color:var(--muted);font-size:14px}
  .auth{max-width:420px;margin:0 auto;background:var(--card);border-radius:24px;padding:32px;box-shadow:0 1px 2px rgba(16,24,40,.04),0 12px 32px rgba(16,24,40,.10)}
  .auth h2{margin:0 0 20px;font-size:21px;font-weight:800}
  .tabs{display:flex;gap:6px;margin-bottom:20px;background:#f1f5f9;padding:5px;border-radius:12px}
  .tabs button{flex:1;padding:11px;border:none;background:transparent;border-radius:9px;cursor:pointer;font-size:14px;font-weight:600;color:var(--muted)}
  .tabs button.on{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(16,24,40,.12)}
  .auth input{width:100%;padding:13px 14px;border:1px solid var(--line);border-radius:12px;font-size:14px;margin-bottom:12px;background:#fbfcfd}
  .auth input:focus{outline:none;border-color:var(--brand);box-shadow:0 0 0 3px rgba(13,148,136,.12)}
  .auth button.primary{width:100%;padding:14px;background:linear-gradient(135deg,var(--brand),var(--brand2));color:#fff;border:none;border-radius:12px;font-size:16px;font-weight:700;cursor:pointer}
  .err{color:#dc2626;font-size:13px;min-height:18px;margin-top:8px;text-align:center}
  .foot{text-align:center;color:var(--muted);font-size:13px;padding:32px 20px;border-top:1px solid var(--line)}
  .foot a{color:var(--muted)}
`;
const LANDING_JS = `
function show(mode){
  document.getElementById('form-login').style.display = mode==='login' ? '' : 'none';
  document.getElementById('form-signup').style.display = mode==='signup' ? '' : 'none';
  document.getElementById('tab-login').className = mode==='login' ? 'on' : '';
  document.getElementById('tab-signup').className = mode==='signup' ? 'on' : '';
}
function err(m){ document.getElementById('err').textContent = m || ''; }
async function post(url, body){
  const r = await fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) });
  const j = await r.json().catch(()=>({}));
  if(!r.ok) throw new Error(j.error || ('HTTP '+r.status));
  return j;
}
async function signup(){
  try{ err(''); const j = await post('/api/auth/signup', { email:document.getElementById('s-email').value, password:document.getElementById('s-password').value, name:document.getElementById('s-name').value }); location.href = j.redirect || '/app'; }
  catch(e){ err(e.message); }
}
async function login(){
  try{ err(''); const j = await post('/api/auth/login', { email:document.getElementById('l-email').value, password:document.getElementById('l-password').value }); location.href = j.redirect || '/app'; }
  catch(e){ err(e.message); }
}
async function upgrade(plan){
  try{
    err('');
    const j = await post('/api/billing/checkout', { plan: plan });
    if(j.url) location.href = j.url;
    else err('付款未開通，請稍後再試');
  }catch(e){
    if(String(e.message).indexOf('未登入') >= 0){ location.href = '#signup'; return; }
    err(e.message);
  }
}
`;
function LANDING_HERO(name) {
  return `<div class="hero">
  <h1>📣 ${name}</h1>
  <p>${config.productTagline}</p>
  <a class="cta" href="#signup">免費開始 →</a>
  <div class="nav">
    <a href="#features">功能</a><a href="#how">點運作</a><a href="#pricing">定價</a><a href="#faq">FAQ</a>
  </div>
</div>`;
}

const LANDING_FEATURES = `<div class="wrap"><div class="grid" id="features">
  <div class="feat"><h3>🔥 熱門 Hook 分析</h3><p>內建高互動 Hook 公式庫（可接 AI），自動搵最啱你嘅開場白。</p></div>
  <div class="feat"><h3>✍️ 生成文案</h3><p>小紅書 + IG 兩款文案，含標題、正文、hashtag、行動呼籲。</p></div>
  <div class="feat"><h3>🎨 統一設計</h3><p>一套品牌視覺模板，自動出 1080×1440（小紅書）同 1080×1080（IG）。</p></div>
  <div class="feat"><h3>⏰ 排程發文</h3><p>草稿 → 審批 → 定時出文；IG 官方 API 自動發，小紅書一鍵發佈包。</p></div>
</div></div>`;

const LANDING_HOW = `<div class="sec alt" id="how"><div class="wrap">
  <h2>點運作</h2><p class="sub">三個步驟，由草稿到發佈</p>
  <div class="steps">
    <div class="step"><div class="n">1</div><h3>揀主題</h3><p>填你要講嘅主題，系統自動分析熱門 Hook</p></div>
    <div class="step"><div class="n">2</div><h3>生成 + 設計</h3><p>AI 出文案，再套你嘅品牌統一設計出圖</p></div>
    <div class="step"><div class="n">3</div><h3>排程發佈</h3><p>審批後定時出文；IG 自動、小紅書一鍵發佈包</p></div>
  </div>
</div></div>`;

const LANDING_PRICING = `<div class="sec" id="pricing"><div class="wrap">
  <h2>定價</h2><p class="sub">揀啱你嘅計劃</p>
  <div class="pricing">
    <div class="plan"><div class="name">Free</div><div class="price">HK$0<span>/月</span></div><ul>
      <li>✅ 1 個工作空間</li><li>✅ 每月 10 篇貼文</li><li>✅ Hook 分析（離線模板）</li><li>✅ 小紅書發佈包</li>
    </ul><button class="main" onclick="document.getElementById('signup').scrollIntoView({behavior:'smooth'})">免費開始</button></div>
    <div class="plan pop"><span class="badge">最受歡迎</span><div class="name">Pro</div><div class="price">HK$299<span>/月</span></div><ul>
      <li>✅ 無限貼文</li><li>✅ AI 生成（接 LLM）</li><li>✅ Instagram 自動發文</li><li>✅ 排程發文</li><li>✅ 優先支援</li>
    </ul><button class="main" onclick="upgrade('pro')">升級 Pro</button></div>
    <div class="plan"><div class="name">Agency</div><div class="price">HK$599<span>/月</span></div><ul>
      <li>✅ 多個工作空間</li><li>✅ 白牌</li><li>✅ 全部 Pro 功能</li><li>✅ API 存取</li>
    </ul><button class="main" onclick="upgrade('agency')">升級 Agency</button></div>
  </div>
</div></div>`;

const LANDING_FAQ = `<div class="sec alt" id="faq"><div class="wrap">
  <h2>常見問題（FAQ）</h2><p class="sub">有疑問？睇下呢度</p>
  <div class="faq">
    <div class="q"><b>要唔要有自己嘅 Instagram 帳戶？</b><p>要。連結你嘅 IG 商業／創作者帳戶先可以自動出文。</p></div>
    <div class="q"><b>小紅書可以全自動發文嗎？</b><p>小紅書官方冇公開 API，我哋做「半自動」：生成圖＋文案＋指引發佈包，你喺 App 一鍵貼上。</p></div>
    <div class="q"><b>可以用 AI 生成內容嗎？</b><p>可以。接返你嘅 LLM key（OpenAI／Anthropic／Gemini）即升級；唔接都有內建離線模板。</p></div>
    <div class="q"><b>有冇試用？</b><p>有。Free 計劃每月 10 篇，唔使信用卡。</p></div>
    <div class="q"><b>我啲內容會唔會公開？</b><p>唔會。每個工作空間獨立隔離，只有你自己嘅團隊睇到。</p></div>
  </div>
</div></div>`;

function LANDING_AUTH(login = false) {
  return `<div class="wrap"><div class="auth" id="signup">
  <div class="tabs">
    <button id="tab-login" class="${login ? 'on' : ''}" onclick="show('login')">登入</button>
    <button id="tab-signup" class="${login ? '' : 'on'}" onclick="show('signup')">免費註冊</button>
  </div>
  <div id="form-login" style="${login ? '' : 'display:none'}">
    <h2>登入</h2>
    <input id="l-email" type="email" placeholder="電郵">
    <input id="l-password" type="password" placeholder="密碼">
    <button class="primary" onclick="login()">登入</button>
  </div>
  <div id="form-signup" style="${login ? 'display:none' : ''}">
    <h2>免費開始</h2>
    <input id="s-name" placeholder="你嘅名字 / 公司名">
    <input id="s-email" type="email" placeholder="電郵">
    <input id="s-password" type="password" placeholder="密碼（最少 8 個字元）">
    <button class="primary" onclick="signup()">建立帳戶</button>
  </div>
  <div class="err" id="err"></div>
</div></div>`;
}

function landing({ login = false } = {}) {
  const name = config.productName;
  return `<!DOCTYPE html>
<html lang="zh-HK">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name} — 社交內容 SaaS</title>
<style>${LANDING_CSS}</style>
</head>
<body>
${LANDING_HERO(name)}
${LANDING_FEATURES}
${LANDING_HOW}
${LANDING_PRICING}
${LANDING_FAQ}
${LANDING_AUTH(login)}
<div class="foot">${name} · 多租戶社交內容 SaaS · <a href="/terms" style="color:inherit">服務條款</a> · <a href="/privacy" style="color:inherit">隱私政策</a></div>
<script>${LANDING_JS}</script>
</body>
</html>`;
}

const APP_CSS = `
  :root{--brand:#0d9488;--brand2:#16a34a;--ink:#0f172a;--muted:#64748b;--bg:#f6f8f9;--card:#fff;--line:#eef2f1}
  *{box-sizing:border-box}
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Helvetica Neue","PingFang HK","Microsoft JhengHei",sans-serif;background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased}
  header{background:linear-gradient(135deg,#0b7a6f,#14b8a6);color:#fff;padding:16px 24px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;box-shadow:0 1px 3px rgba(16,24,40,.12)}
  header h1{font-size:20px;font-weight:800;letter-spacing:-.3px;margin:0}
  header select,header button{font-size:13px;padding:8px 12px;border:none;border-radius:10px}
  header select{background:rgba(255,255,255,.9);color:var(--ink)}
  header button{background:rgba(255,255,255,.2);color:#fff;cursor:pointer;font-weight:600}
  .wrap{max-width:1120px;margin:24px auto;padding:0 20px}
  .chips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px}
  .chip{background:var(--card);border-radius:999px;padding:6px 14px;font-size:12px;color:var(--muted);box-shadow:0 1px 2px rgba(16,24,40,.06)}
  .cards{display:grid;gap:18px}
  .card{background:var(--card);border-radius:18px;padding:22px;box-shadow:0 1px 2px rgba(16,24,40,.04),0 6px 20px rgba(16,24,40,.05)}
  .card h2{margin:0 0 14px;font-size:16px;font-weight:700}
  .row{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end}
  label{font-size:12px;color:var(--muted);display:block;margin-bottom:5px;font-weight:500}
  input,select,textarea{font-size:14px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:#fbfcfd}
  input:focus,select:focus,textarea:focus{outline:none;border-color:var(--brand);box-shadow:0 0 0 3px rgba(13,148,136,.12)}
  input,select{min-width:170px}
  textarea{width:100%;min-height:70px;resize:vertical}
  button{background:linear-gradient(135deg,var(--brand),var(--brand2));color:#fff;border:none;padding:10px 18px;border-radius:10px;cursor:pointer;font-size:14px;font-weight:600}
  button:hover{filter:brightness(1.03)}
  button.secondary{background:#f1f5f9;color:var(--ink)}
  button.danger{background:#ef4444}
  button.small{padding:6px 11px;font-size:12px;border-radius:8px}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th,td{text-align:left;padding:10px 8px;border-bottom:1px solid var(--line);vertical-align:top}
  th{color:var(--muted);font-weight:600;font-size:12px}
  .tag{display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;background:#f1f5f9;color:#475569}
  .tag.draft{background:#fef3c7;color:#92400e}
  .tag.approved{background:#ccfbf1;color:#0f766e}
  .tag.published{background:#dcfce7;color:#166534}
  .tag.failed{background:#fee2e2;color:#991b1b}
  .tag.ready{background:#dbeafe;color:#1d4ed8}
  .tag.rejected{background:#e2e8f0;color:#475569}
  .hook{background:#f8fafc;border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin-bottom:8px;cursor:pointer;font-size:13px;transition:border-color .12s}
  .hook:hover{border-color:var(--brand)}
  .hook.selected{border-color:var(--brand);background:#ecfdf5}
  img.preview{max-width:90px;max-height:120px;border-radius:10px;border:1px solid var(--line)}
  .muted{color:var(--muted);font-size:12px}
`;

const APP_HTML = `
<header>
  <h1>📣 $NAME$</h1>
  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
    <select id="ws-select" onchange="switchWs(this.value)"></select>
    <span id="who" style="font-size:13px;opacity:.9"></span>
    <button onclick="logout()">登出</button>
  </div>
</header>

<div class="wrap">
  <div class="chips" id="chips"></div>

  <div class="cards">
    <div class="card">
      <h2>✨ 生成新貼文</h2>
      <div class="row">
        <div><label>主題</label><input id="f-topic" placeholder="例如：排班 / 計糧 / 網店"></div>
        <div><label>平台</label>
          <select id="f-platform">
            <option value="both">小紅書 + Instagram</option>
            <option value="xiaohongshu">小紅書</option>
            <option value="instagram">Instagram</option>
          </select>
        </div>
        <div><label>排程時間（可選）</label><input id="f-schedule" type="datetime-local"></div>
        <div><label>&nbsp;</label><button onclick="generate()">生成草稿</button></div>
      </div>
      <div id="gen-result" class="muted"></div>
    </div>

    <div class="card">
      <h2>📷 上傳圖片 → 生成 Carousel（多圖貼文）</h2>
      <div class="row">
        <div><label>主題</label><input id="c-topic" placeholder="例如：網店 / 排班"></div>
        <div><label>揀相（可多張）</label><input id="c-files" type="file" accept="image/*" multiple style="min-width:200px"></div>
        <div><label>平台</label>
          <select id="c-platform">
            <option value="xiaohongshu">小紅書</option>
            <option value="instagram">Instagram</option>
          </select>
        </div>
        <div><label>&nbsp;</label><button onclick="carousel()">上傳並生成</button></div>
      </div>
      <p class="muted">系統會自動加一張品牌封面 + 你上傳嘅相，生成多圖貼文（含文案）。</p>
      <div id="car-result" class="muted"></div>
    </div>

    <div class="card">
      <h2>🔥 熱門 Hook 分析（撳一下可選用）</h2>
      <div class="row">
        <div><label>主題</label><input id="h-topic"></div>
        <div><label>平台</label>
          <select id="h-platform">
            <option value="both">全部</option>
            <option value="xiaohongshu">小紅書</option>
            <option value="instagram">Instagram</option>
          </select>
        </div>
        <div><label>&nbsp;</label><button onclick="loadHooks()">分析</button></div>
      </div>
      <div id="hooks" style="margin-top:12px"></div>
    </div>

    <div class="card">
      <h2>📋 貼文（草稿 → 審批 → 排程 → 發佈）</h2>
      <div style="text-align:right;margin-bottom:8px"><button class="secondary small" onclick="loadPosts()">🔄 重新整理</button></div>
      <div style="overflow-x:auto"><table id="posts"><thead><tr>
        <th>ID</th><th>平台</th><th>狀態</th><th>圖</th><th>標題 / 正文摘錄</th><th>排程時間</th><th>動作</th>
      </tr></thead><tbody></tbody></table></div>
    </div>

    <div class="card">
      <h2>🎨 品牌檔案（統一設計來源）</h2>
      <div class="row">
        <div><label>品牌名</label><input id="b-name"></div>
        <div><label>口號</label><input id="b-tagline"></div>
        <div><label>Logo 字</label><input id="b-logo" style="min-width:70px"></div>
        <div><label>主色</label><input type="color" id="b-primary" style="min-width:50px;padding:2px"></div>
        <div><label>強調色</label><input type="color" id="b-accent" style="min-width:50px;padding:2px"></div>
        <div><label>IG 帳號</label><input id="b-ig" style="min-width:110px"></div>
        <div><label>小紅書帳號</label><input id="b-xhs" style="min-width:110px"></div>
      </div>
      <div style="margin-top:8px"><label>產品描述</label><textarea id="b-desc" style="min-height:50px"></textarea></div>
      <div style="margin-top:8px"><label>預設 hashtag（逗號分隔）</label><input id="b-tags" style="width:100%"></div>
      <div style="margin-top:10px"><button onclick="saveBrand()">儲存品牌</button></div>
    </div>

    <div class="card">
      <h2>📸 Instagram 連線（出文用）</h2>
      <div class="row">
        <div style="flex:1;min-width:220px"><label>IG Access Token</label><input id="ig-token" style="width:100%" placeholder="EAAG..."></div>
        <div><label>IG User ID</label><input id="ig-uid"></div>
      </div>
      <p class="muted">未接 Meta OAuth 前，先喺度貼你自己 workspace 嘅 token／ID（每個 workspace 各自）。</p>
      <div style="margin-top:8px"><button onclick="saveIg()">儲存 IG 連線</button></div>
    </div>
  </div>
</div>
`;

const APP_SCRIPT = `
let selectedHook = '';
const S = window.INIT || {};
const esc = (s) => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fmt(d){ if(!d) return '-'; const t = new Date(d); if(isNaN(t)) return '-'; return t.toLocaleString('zh-HK',{hour12:false}); }
function fmtLocal(dt){ if(!dt) return ''; const t = new Date(dt); if(isNaN(t)) return ''; const p=n=>String(n).padStart(2,'0'); return t.getFullYear()+'-'+p(t.getMonth()+1)+'-'+p(t.getDate())+'T'+p(t.getHours())+':'+p(t.getMinutes()); }
async function api(url, opts){ const r = await fetch(url, opts); const j = await r.json().catch(()=>({})); if(!r.ok) throw new Error(j.error||('HTTP '+r.status)); return j; }

function currentWs(){ return (S.workspaces||[]).find(w=>w.id===S.wsId) || (S.workspaces||[])[0] || {}; }

function renderHeader(){
  const sel = document.getElementById('ws-select');
  sel.innerHTML = (S.workspaces||[]).map(w=>'<option value="'+w.id+'"'+(w.id===S.wsId?' selected':'')+'>'+esc(w.name)+'</option>').join('');
  document.getElementById('who').textContent = S.userName ? ('👤 '+S.userName) : '';
}

async function switchWs(id){ try{ await api('/api/workspace/switch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({workspaceId:Number(id)})}); location.reload(); }catch(e){ alert(e.message); } }
async function addWs(){ const name = prompt('新工作空間名稱'); if(!name) return; try{ await api('/api/workspaces',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name})}); location.reload(); }catch(e){ alert(e.message); } }
async function logout(){ try{ await api('/api/auth/logout',{method:'POST'}); }catch(e){} location.href='/'; }

async function loadStatus(){
  try{
    const s = await api('/api/status');
    const ws = currentWs();
    document.getElementById('chips').innerHTML =
      '<span class="chip">LLM: '+(s.llm.configured?s.llm.provider:'離線模板')+'</span>'+
      '<span class="chip">IG: '+(s.instagram.configured?'已連接':'未設定')+'</span>'+
      '<span class="chip">小紅書: 半自動</span>'+
      '<span class="chip">計劃: '+esc(ws.plan||'free')+'</span>'+
      '<span class="chip">配額: '+(ws.quota_used||0)+'/'+(ws.quota_limit||0)+'</span>';
  }catch(e){ console.error(e); }
}

async function loadBrand(){
  try{
    const { brand } = await api('/api/brand');
    document.getElementById('b-name').value = brand.brand_name||'';
    document.getElementById('b-tagline').value = brand.tagline||'';
    document.getElementById('b-logo').value = brand.logo_text||'';
    document.getElementById('b-primary').value = brand.primary_color||'#128c7e';
    document.getElementById('b-accent').value = brand.accent_color||'#ffe082';
    document.getElementById('b-ig').value = brand.handle_ig||'';
    document.getElementById('b-xhs').value = brand.handle_xhs||'';
    document.getElementById('b-desc').value = brand.product_description||'';
    document.getElementById('b-tags').value = brand.default_hashtags||'';
  }catch(e){ console.error(e); }
}

async function saveBrand(){
  try{
    await api('/api/brand',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
      brand_name:document.getElementById('b-name').value,
      tagline:document.getElementById('b-tagline').value,
      logo_text:document.getElementById('b-logo').value,
      primary_color:document.getElementById('b-primary').value,
      accent_color:document.getElementById('b-accent').value,
      handle_ig:document.getElementById('b-ig').value,
      handle_xhs:document.getElementById('b-xhs').value,
      product_description:document.getElementById('b-desc').value,
      default_hashtags:document.getElementById('b-tags').value
    })});
    alert('✅ 已儲存品牌檔案');
  }catch(e){ alert('儲存失敗：'+e.message); }
}

async function saveIg(){
  try{
    await api('/api/workspace/ig',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
      ig_access_token:document.getElementById('ig-token').value,
      ig_user_id:document.getElementById('ig-uid').value
    })});
    alert('✅ 已儲存 IG 連線');
    loadStatus();
  }catch(e){ alert(e.message); }
}

async function loadHooks(){
  try{
    const topic = document.getElementById('h-topic').value || '我的產品';
    const platform = document.getElementById('h-platform').value;
    const r = await api('/api/hooks?topic='+encodeURIComponent(topic)+'&platform='+platform);
    document.getElementById('hooks').innerHTML = r.hooks.map((h)=>
      '<div class="hook" data-text="'+esc(h.text)+'" onclick="pickHook(this)">'+
      '<b>'+esc(h.formula)+'</b> · '+esc(h.text)+' <span class="muted">('+esc(h.source)+')</span></div>').join('');
  }catch(e){ alert('分析失敗：'+e.message); }
}

function pickHook(el){
  document.querySelectorAll('.hook').forEach(x=>x.classList.remove('selected'));
  el.classList.add('selected');
  selectedHook = el.getAttribute('data-text');
}

async function generate(){
  try{
    const body = { topic: document.getElementById('f-topic').value || '我的產品', platform: document.getElementById('f-platform').value, scheduled_at: document.getElementById('f-schedule').value || null };
    if(selectedHook) body.hook = selectedHook;
    document.getElementById('gen-result').textContent = '生成中…（含設計圖渲染，需數秒）';
    const r = await api('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    document.getElementById('gen-result').innerHTML = '✅ 已生成 '+r.posts.length+' 篇草稿：#'+r.posts.map(p=>p.id).join(', #');
    loadPosts(); loadStatus();
  }catch(e){ document.getElementById('gen-result').textContent = '❌ '+e.message; }
}
`;

const APP_SCRIPT2 = `
async function loadPosts(){
  try{
    const { posts } = await api('/api/posts');
    const tb = document.querySelector('#posts tbody');
    tb.innerHTML = posts.map(p=>{
      let imgs; try{imgs=JSON.parse(p.image_paths||'[]')}catch(e){imgs=[]}
      const img = imgs[0] ? '<img class="preview" src="/'+esc(imgs[0])+'">' : '-';
      const when = p.scheduled_at ? fmtLocal(p.scheduled_at) : '';
      let actions = '';
      if(p.status==='draft'||p.status==='rejected') actions+=actBtn(p.id,'approve','✅審批','secondary');
      if(p.status==='draft'||p.status==='rejected') actions+=actBtn(p.id,'reject','✕拒絕','danger');
      if(p.status==='approved') actions+=actBtn(p.id,'publish','🚀即發','secondary');
      if(p.platform==='xiaohongshu'||p.platform==='both') actions+='<button class="small secondary" onclick="pkg('+p.id+')">📦發佈包</button>';
      return '<tr><td>'+p.id+'</td>'+
        '<td>'+(p.platform==='xiaohongshu'?'小紅書':p.platform==='instagram'?'IG':'兩者')+'</td>'+
        '<td><span class="tag '+esc(p.status)+'">'+esc(p.status)+'</span></td>'+
        '<td>'+img+'</td>'+
        '<td style="min-width:220px"><b>'+esc(p.title||'')+'</b><br><span class="muted">'+esc((p.body||'').slice(0,80))+'</span></td>'+
        '<td>'+fmt(p.scheduled_at)+'</td>'+
        '<td style="white-space:nowrap">'+(when?'<input type="datetime-local" value="'+when+'" onchange="setAt('+p.id+',this.value)" style="min-width:150px;padding:5px;font-size:12px">':'')+actions+'</td></tr>';
    }).join('');
  }catch(e){ console.error(e); }
}

function actBtn(id,action,label,cls){ return '<button class="small '+cls+'" onclick="act('+id+',\\''+action+'\\')">'+label+'</button> '; }

async function setAt(id,v){ try{ await api('/api/posts/'+id+'/approve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({scheduled_at:v||null})}); loadPosts(); }catch(e){ alert(e.message); } }

async function act(id,action){
  try{
    if(action==='publish' && !confirm('確定要立即發佈 #'+id+'？（IG 會即時出文）')) return;
    await api('/api/posts/'+id+'/'+action,{method:'POST'});
    loadPosts();
  }catch(e){ alert(e.message); }
}

async function pkg(id){
  try{
    const r = await api('/api/posts/'+id+'/package');
    alert('📦 發佈包位置：\\n'+r.package.dir);
  }catch(e){ alert(e.message); }
}

async function uploadFile(f){
  const buf = await f.arrayBuffer();
  const r = await fetch('/api/upload', { method:'POST', headers:{'Content-Type': f.type || 'image/png'}, body: buf });
  const j = await r.json().catch(()=>({}));
  if(!r.ok) throw new Error(j.error || ('HTTP '+r.status));
  return j.url;
}
async function carousel(){
  const files = document.getElementById('c-files').files;
  if(!files || !files.length){ alert('請先揀相'); return; }
  const topic = document.getElementById('c-topic').value || '我的品牌';
  const platform = document.getElementById('c-platform').value;
  document.getElementById('car-result').textContent = '上傳中…';
  try{
    const urls = [];
    for(const f of files){ urls.push(await uploadFile(f)); }
    const r = await api('/api/generate/carousel',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({topic, platform, images:urls})});
    document.getElementById('car-result').innerHTML = '✅ 已生成 carousel 草稿 #'+r.post.id;
    loadPosts();
  }catch(e){ document.getElementById('car-result').textContent = '❌ '+e.message; }
}

renderHeader(); loadStatus(); loadBrand(); loadPosts(); loadHooks();
`;

function app(data = {}) {
  const init = {
    userName: data.user ? data.user.name : '',
    wsId: data.workspace ? data.workspace.id : null,
    workspaces: (data.workspaces || []).map((w) => ({ id: w.id, name: w.name, plan: w.plan, quota_used: w.quota_used, quota_limit: w.quota_limit }))
  };
  const initJson = JSON.stringify(init).replace(/</g, '\\u003c');
  return [
    '<!DOCTYPE html><html lang="zh-HK"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>' + config.productName + ' · Dashboard</title><style>',
    APP_CSS,
    '</style></head><body>',
    APP_HTML.replace('$NAME$', config.productName),
    '<script>window.INIT = ' + initJson + ';</' + 'script>',
    '<script>',
    APP_SCRIPT,
    APP_SCRIPT2,
    '</' + 'script></body></html>'
  ].join('\n');
}

function h(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function legalPage(title, content) {
  const name = config.productName;
  return `<!DOCTYPE html>
<html lang="zh-HK">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — ${h(name)}</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Helvetica Neue","PingFang HK","Microsoft JhengHei",sans-serif;background:#f6f8f9;color:#0f172a;line-height:1.7;-webkit-font-smoothing:antialiased}
  header{background:linear-gradient(135deg,#0b7a6f,#14b8a6);color:#fff;padding:18px 24px}
  header a{color:#fff;text-decoration:none;font-weight:700;font-size:15px}
  .wrap{max-width:760px;margin:32px auto;padding:0 20px}
  .card{background:#fff;border-radius:20px;padding:36px;box-shadow:0 1px 2px rgba(16,24,40,.04),0 10px 30px rgba(16,24,40,.08)}
  h1{font-size:26px;font-weight:800;letter-spacing:-.5px;margin:0 0 6px}
  h2{font-size:17px;margin-top:26px;font-weight:700}
  p,li{font-size:15px;color:#475569}
  .muted{color:#94a3b8;font-size:12px}
</style>
</head>
<body>
<header><a href="/">← ${h(name)}</a></header>
<div class="wrap"><div class="card">
<h1>${title}</h1>
<p class="muted">最後更新：${new Date().getFullYear()} 年</p>
${content}
</div></div>
</body>
</html>`;
}

function terms() {
  const name = config.productName;
  return legalPage('服務條款', `
<h2>1. 服務說明</h2>
<p>${name} 提供社交媒體內容生成、統一平面設計及排程發文服務，支援小紅書與 Instagram。部分功能（例如 Instagram 自動發文）需由你連結自己嘅第三方平台帳戶。</p>
<h2>2. 帳戶與責任</h2>
<p>你須為自己帳戶下嘅一切內容負責，並確保內容合法、唔侵犯他人權利。每個工作空間嘅內容互相隔離。</p>
<h2>3. 付費與計劃</h2>
<p>Free 計劃每月有貼文配額；升級 Pro 或 Agency 計劃後解除限制。付款一經成功，即時啟用對應計劃。</p>
<h2>4. 第三方平台</h2>
<p>Instagram 發文經官方 Graph API；小紅書因官方無公開 API，採用「生成發佈包、手動貼上」嘅半自動方式。第三方平台嘅政策或限制變更，可能影響服務。</p>
<h2>5. 免責聲明</h2>
<p>本服務不保證任何曝光或商業成果。AI 生成內容僅供參考，發佈前請你自行審核。</p>
<h2>6. 終止</h2>
<p>你或我哋可隨時終止服務。如有濫用或違法行為，我哋保留即時終止帳戶嘅權利。</p>`);
}

function privacy() {
  const name = config.productName;
  return legalPage('隱私政策', `
<h2>1. 我哋收集咩資料</h2>
<p>帳戶資料（電郵、姓名）、品牌檔案、貼文內容、你自願提供嘅 Instagram 連線 token、瀏覽記錄。</p>
<h2>2. 用途</h2>
<p>用嚟提供內容生成、發文、排程服務，以及改善服務、處理付款同技術支援。</p>
<h2>3. 資料儲存與安全</h2>
<p>資料儲存喺我哋嘅伺服器，密碼以加鹽雜湊方式儲存。我會採取合理措施保護，但無法保證 100% 安全。</p>
<h2>4. 第三方</h2>
<p>付款經 Stripe、Instagram 發文經 Meta（Facebook）、AI 生成經你所選嘅 LLM 供應商（如有）。相關第三方會按其私隱政策處理資料。</p>
<h2>5. 你嘅權利</h2>
<p>你可要求查閱、更正或刪除你嘅個人資料，聯絡方式見下方。</p>
<h2>6. 聯絡</h2>
<p>如有私隱相關問題，請透過網站聯絡我哋。</p>`);
}

module.exports = { landing, app, terms, privacy };