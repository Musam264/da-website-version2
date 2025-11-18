#!/bin/bash

# Certbot이 추가한 HTTP→HTTPS 리다이렉트 문제 해결

echo "🔧 Certbot 리다이렉트 문제 해결 중..."
echo ""

# 1. 현재 Nginx 설정 확인
echo "1️⃣ 현재 Nginx 설정 확인:"
echo "   전체 설정 파일:"
sudo cat /etc/nginx/sites-available/da-website
echo ""

# 2. HTTPS 블록 확인
echo "2️⃣ HTTPS 블록 확인:"
if sudo grep -q "listen 443" /etc/nginx/sites-available/da-website; then
    echo "   ✅ HTTPS 블록이 있습니다"
    sudo grep -A 5 "listen 443" /etc/nginx/sites-available/da-website
else
    echo "   ⚠️  HTTPS 블록이 없습니다"
fi
echo ""

# 3. HTTP 리다이렉트 확인
echo "3️⃣ HTTP 리다이렉트 확인:"
if sudo grep -q "return 301" /etc/nginx/sites-available/da-website; then
    echo "   ⚠️  HTTP→HTTPS 리다이렉트가 있습니다"
    sudo grep -B 2 -A 2 "return 301" /etc/nginx/sites-available/da-website
else
    echo "   ✅ HTTP 리다이렉트가 없습니다"
fi
echo ""

# 4. 설정 백업
echo "4️⃣ 설정 백업 중..."
sudo cp /etc/nginx/sites-available/da-website /etc/nginx/sites-available/da-website.backup.$(date +%Y%m%d_%H%M%S)
echo "   ✅ 백업 완료"
echo ""

# 5. 새로운 설정 생성 (HTTP와 HTTPS 모두 프록시하도록)
echo "5️⃣ 새로운 설정 생성 중..."
sudo tee /etc/nginx/sites-available/da-website > /dev/null <<'EOF'
# HTTP 서버 블록
server {
    listen 80;
    server_name daseong.com www.daseong.com;

    # Certbot 인증을 위한 임시 설정
    location /.well-known/acme-challenge/ {
        root /var/www/html;
        try_files $uri =404;
    }

    # API 요청은 백엔드로
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Port $server_port;
    }

    # 프론트엔드로 프록시
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host localhost;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Port $server_port;
        proxy_cache_bypass $http_upgrade;
        
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}

# HTTPS 서버 블록 (Certbot이 생성한 인증서 사용)
server {
    listen 443 ssl;
    server_name daseong.com www.daseong.com;

    # SSL 인증서 (Certbot이 생성)
    ssl_certificate /etc/letsencrypt/live/daseong.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/daseong.com/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # API 요청은 백엔드로
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Port $server_port;
    }

    # 프론트엔드로 프록시
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host localhost;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Port $server_port;
        proxy_cache_bypass $http_upgrade;
        
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
EOF

echo "   ✅ 설정 파일 생성 완료"
echo ""

# 6. 설정 테스트
echo "6️⃣ Nginx 설정 테스트:"
if sudo nginx -t; then
    echo "   ✅ 설정이 올바릅니다"
else
    echo "   ❌ 설정에 오류가 있습니다"
    exit 1
fi
echo ""

# 7. Nginx 재시작
echo "7️⃣ Nginx 재시작 중..."
sudo systemctl reload nginx
if [ $? -eq 0 ]; then
    echo "   ✅ Nginx 재시작 완료"
else
    echo "   ⚠️  Nginx 재시작 실패"
    exit 1
fi
echo ""

# 8. 테스트
echo "8️⃣ 테스트 중..."
sleep 2

echo "   HTTP 접속 테스트:"
HTTP_RESPONSE=$(curl -s -L http://127.0.0.1 | head -c 100)
if echo "$HTTP_RESPONSE" | grep -q "<!doctype html"; then
    echo "   ✅ HTTP 접속 성공!"
    echo "   응답: $HTTP_RESPONSE"
else
    echo "   ⚠️  HTTP 접속 실패"
    echo "   응답: $HTTP_RESPONSE"
fi
echo ""

echo "   HTTPS 접속 테스트:"
HTTPS_RESPONSE=$(curl -s -k -L https://127.0.0.1 | head -c 100)
if echo "$HTTPS_RESPONSE" | grep -q "<!doctype html"; then
    echo "   ✅ HTTPS 접속 성공!"
    echo "   응답: $HTTPS_RESPONSE"
else
    echo "   ⚠️  HTTPS 접속 실패"
    echo "   응답: $HTTPS_RESPONSE"
fi
echo ""

echo "✅ 완료!"
echo ""
echo "💡 이제 http://daseong.com 과 https://daseong.com 모두 작동해야 합니다"

