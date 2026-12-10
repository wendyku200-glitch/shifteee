# 內容平台 — 部署指引（用 shifteee.com 子域名做「分線公司」）

> 目標：唔使買新 domain，用 `content.shifteee.com` 做獨立分線站，
> 同主站 `shifteee.com` 並存，兩者完全分開 run。

## 一、分線公司概念（Sub-brand）

| | 主產品 | 分線產品 |
|---|---|---|
| 品牌 | 更容易Eee / ShiftE+ | 內容平台（可自訂名，如 Content＋） |
| 網址 | `shifteee.com` | `content.shifteee.com` |
| Port | 3000 | 3100 |
| 資料庫 | `database.sqlite` | `content-platform/data.sqlite` |

同一個 domain、唔使開新公司、唔使再付款，淨係加一條 DNS + 一個 Nginx block。

> ⚡ 想快：喺 `content-platform/` 目錄直接跑 `bash deploy.sh`，下面步驟 2–5 佢會自動幫你做。

## 二、開通步驟

### 1. DNS 加 A record（去你買 domain 嘅平台）

| Type | Host | Value | TTL |
|------|------|-------|-----|
| A | `content` | 你 VPS 嘅 IP | Auto |

### 2. 設定環境變數

```bash
cd content-platform
cp .env.example .env
# 編輯 .env：
CONTENT_PUBLIC_BASE_URL=https://content.shifteee.com
SESSION_SECRET=<長隨機字串>
```

### 3. PM2 起獨立 process

```bash
cd content-platform
pm2 start ecosystem.config.js     # 已包好 name / port / restart 設定
pm2 save
pm2 startup                       # 跟佢顯示嘅指令 copy 一次並執行
```

### 4. Nginx reverse proxy

設定檔已準備好喺 `../deploy/content-platform.nginx.conf`，直接 copy + 啟用：

```bash
sudo cp ../deploy/content-platform.nginx.conf /etc/nginx/sites-available/content-platform
sudo ln -s /etc/nginx/sites-available/content-platform /etc/nginx/sites-enabled/content-platform
sudo nginx -t && sudo systemctl reload nginx
```

### 5. 免費 SSL（Let's Encrypt）

```bash
sudo certbot --nginx -d content.shifteee.com
```

完成後即可瀏覽 `https://content.shifteee.com`（Landing）同登入後 `/app`（Dashboard）。

## 三、注意

- 兩個站（3000 / 3100）喺同一部機並存，各自獨立 DB、獨立登入、獨立 cookie。
- **免獨立 npm install**：content-platform 喺同一個 repo 入面，會自然載到上層 `node_modules`（express / sequelize / sqlite3 / puppeteer 已齊），所以 `cd content-platform && pm2 start ecosystem.config.js` 就得。
- IG 出文要靠 `CONTENT_PUBLIC_BASE_URL`（公開 HTTPS 網址）提供圖片 URL，
  所以呢個值一定要設成 `https://content.shifteee.com`。
- Stripe：`STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`；webhook 指去
  `https://content.shifteee.com/webhooks/stripe`（訂閱 `checkout.session.completed`）。

## 四、商品化 Roadmap

- [x] 多租戶登入 / 工作空間
- [x] 生成管線（Hook / 文案 / 設計 / 排程）
- [x] Landing 銷售頁（定價 / FAQ / 條款 / 私隱）
- [x] Stripe 升級 + 每月配額重設
- [ ] Meta OAuth（取代貼 token）
- [ ] Email 驗證 / 忘記密碼
- [ ] 多圖 carousel / 影片封面