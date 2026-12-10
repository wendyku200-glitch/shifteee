// PM2 進程設定 — 內容平台（Content Platform，分線產品）
// 用法（喺 content-platform/ 目錄入面）：pm2 start ecosystem.config.js
// 環境變數（SESSION_SECRET、CONTENT_PUBLIC_BASE_URL、Stripe…）喺 content-platform/.env 填
//
// 注意：呢個產品唔使 Chromium（唔同 ShiftE+），所以記憶體上限較細。

module.exports = {
  apps: [
    {
      name: 'content-platform',
      script: 'server.js',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '500M',
      restart_delay: 3000,
      env: {
        NODE_ENV: 'production',
        CONTENT_PORT: 3100
      }
    }
  ]
};