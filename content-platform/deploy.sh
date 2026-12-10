#!/usr/bin/env bash
# ============================================================
# 內容平台（Content Platform）— VPS 一鍵部署腳本
# 用法（喺 content-platform/ 目錄，以 root 執行）：
#   bash deploy.sh
# 前置：已裝 Node 20+ / npm / pm2 / nginx / certbot（見 ../deploy/DNS-RECORDS.md）
# ============================================================
set -e

echo "==> 1) 準備 .env"
if [ ! -f .env ]; then
  cp .env.example .env
  echo ""
  echo "   已建立 .env，請先編輯（nano .env）填好至少："
  echo "   - CONTENT_PUBLIC_BASE_URL=https://content.shifteee.com"
  echo "   - SESSION_SECRET=<長隨機字串>"
  echo "   - （如需收費）STRIPE_SECRET_KEY=... / STRIPE_WEBHOOK_SECRET=..."
  echo ""
  echo "   改完再跑一次 bash deploy.sh 繼續。"
  exit 0
fi
grep -q 'CONTENT_PUBLIC_BASE_URL=' .env && echo "   ✅ .env 已存在" || echo "   ⚠️  提你補返 CONTENT_PUBLIC_BASE_URL"

echo "==> 2) PM2 起 process"
pm2 start ecosystem.config.js
pm2 save

echo "==> 3) Nginx 反代"
cp ../deploy/content-platform.nginx.conf /etc/nginx/sites-available/content-platform
ln -sf /etc/nginx/sites-available/content-platform /etc/nginx/sites-enabled/content-platform
nginx -t && systemctl reload nginx

echo "==> 4) 免費 HTTPS"
certbot --nginx -d content.shifteee.com || echo "⚠️  certbot 未裝或未成功；可稍後再跑：certbot --nginx -d content.shifteee.com"

echo ""
echo "✅ 完成！瀏覽：https://content.shifteee.com"
echo "   登入後 Dashboard：https://content.shifteee.com/app"