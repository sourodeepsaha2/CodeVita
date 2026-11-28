#!/usr/bin/env bash
# AlgoLog Automated Deployment Script for Ubuntu / AWS EC2
set -euo pipefail

echo "=========================================="
echo " Starting AlgoLog Automated Deployment"
echo "=========================================="

APP_DIR="/var/www/algolog"

if [ -d "$APP_DIR" ]; then
    echo "Updating existing installation at $APP_DIR..."
    cd "$APP_DIR"
    git pull origin main
else
    echo "Setting up application at current directory..."
    APP_DIR="$(pwd)"
fi

# 1. Backend update
echo "--- Installing backend dependencies ---"
cd "$APP_DIR/backend"
npm ci --production

# 2. Frontend build
echo "--- Building frontend assets ---"
cd "$APP_DIR/frontend"
npm ci
npm run build

# 3. Process management with PM2
echo "--- Reloading backend service ---"
cd "$APP_DIR/backend"
if command -v pm2 &>/dev/null; then
    pm2 restart algolog-api 2>/dev/null || pm2 start src/index.js --name algolog-api
    pm2 save
else
    echo "Notice: PM2 is not installed globally. Run 'npm install -g pm2' to daemonize the API."
fi

# 4. Nginx reload if present
if command -v nginx &>/dev/null && [ -f /etc/nginx/sites-available/algolog ]; then
    echo "--- Testing and reloading Nginx ---"
    sudo nginx -t
    sudo systemctl reload nginx
fi

echo "=========================================="
echo " AlgoLog Deployment Completed Successfully!"
echo "=========================================="
