# 內容平台（Content Platform）— 多租戶社交內容 SaaS

同 **ShiftE+** 完全分開嘅獨立產品：AI Hot Hook 分析 + 文案 + 統一設計 + 排程發文（小紅書 / Instagram）。

- 獨立 server、獨立 SQLite、獨立登入/多租戶、獨立部署
- **唔 depend on** ShiftE+ 嘅 `index.js`，將來可整個資料夾搬去自己 repo

## 快速開始

```bash
cd content-platform
cp .env.example .env      # 改 SESSION_SECRET / CONTENT_PUBLIC_BASE_URL
node server.js            # 預設 http://localhost:3100
# 或 pm2 start server.js --name content-platform
```

> 本資料夾喺 monorepo 內，會都係用返上層 `node_modules`。搬去自己 repo 後，先
> `npm install`（見 package.json 依賴清單）。

## 多租戶模型

```
User ──< Membership >── Workspace ──1:1── BrandProfile
                                  └─< Post
                                  (HookBank: workspace_id=null 為全域模板)
```

- 一個 user 可有多個 workspace（agency 模式）
- 每個 workspace：自己嘅品牌檔案、IG token、貼文、配額

## 收費（第一版：plan + 配額佔位，Stripe 之後再加）

| plan | quota | 說明 |
|------|-------|------|
| free | 10 篇/月 | 試用 |
| pro | 無限 | 升級（`Workspace.quota_limit` 可改） |
| agency | 多 workspace | 代理/白牌 |

## 認證

- 密碼：Node 內建 `crypto.scrypt`（加鹽）
- 登入：HMAC 簽名 token（httpOnly cookie），唔使 JWT/session 套件
- 記得喺 `.env` 設定 `SESSION_SECRET`（長隨機字串）

## API（登入後）

| 方法 | 路徑 | 用途 |
|------|------|------|
| POST | `/api/auth/signup` / `/login` / `/logout` | 認證 |
| GET | `/api/me` | 使用者 + workspaces |
| POST | `/api/workspaces` / `/api/workspace/switch` | 工作空間 |
| GET/POST | `/api/brand` | 品牌檔案 |
| POST | `/api/workspace/ig` | 貼 workspace 嘅 IG token/ID |
| GET | `/api/hooks` / `/api/status` | Hook 分析 / 狀態 |
| POST | `/api/generate` | 生成貼文草稿 |
| GET | `/api/posts` | 貼文列表 |
| POST | `/api/posts/:id/approve` · `reject` · `publish` | 審批/發佈 |
| GET | `/api/posts/:id/package` | 小紅書發佈包 |

## Instagram 出文（官方 Graph API）

每個 workspace 各自連線（`/api/workspace/ig`），需要：
- IG 商業/創作者帳戶 + Facebook Page
- App `instagram_content_publish` + `instagram_basic` 權限（要 App Review + 商業驗證）
- 對外 HTTPS 網址 `CONTENT_PUBLIC_BASE_URL`，令生成圖片可供 IG 下載

> 現時係「貼 token」簡化版；正式上線建議升級做 **Meta Login OAuth**。

## 小紅書（半自動）

官方冇公開 API → 系統生成「圖 + 文案 + 指引」發佈包，喺 App 內一鍵貼上。

## 暫緩 / 之後要做

- [ ] Stripe 收費 + 配額重設（每月）
- [ ] Meta OAuth（取代貼 token）
- [ ] Email 驗證 / 忘記密碼
- [ ] 多圖 carousel / 影片封面
- [ ] 每日內容排程報表
- [ ] 原生 App（iOS/Android）