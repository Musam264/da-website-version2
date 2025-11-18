#!/bin/bash

# 최종 Nginx 설정 수정 스크립트

echo "🔧 최종 Nginx 설정 수정 중..."
echo ""

# 1. 모든 Nginx 설정 파일 확인
echo "1️⃣ 모든 Nginx 설정 파일 확인:"
echo "   sites-available:"
sudo ls -la /etc/nginx/sites-available/
echo ""
echo "   sites-enabled:"
sudo ls -la /etc/nginx/sites-enabled/
echo ""

# 2. Certbot이 생성한 설정 파일 확인
echo "2️⃣ Certbot 설정 파일 확인:"
if [ -f "/etc/letsencrypt/renewal/daseong.com.conf" ]; then
    echo "   ✅ Certbot 설정 파일 발견"
    sudo grep -A 5 "server_name" /etc/letsencrypt/renewal/daseong.com.conf | head -10
else
    echo "   ⚠️  Certbot 설정 파일을 찾을 수 없습니다"
fi
echo ""

# 3. 현재 활성화된 모든 설정 파일 확인
echo "3️⃣ 활성화된 설정 파일 내용:"
for file in /etc/nginx/sites-enabled/*; do
    if [ -f "$file" ]; then
        echo "   파일: $file"
        sudo cat "$file" | head -20
        echo "   ---"
    fi
done
echo ""

# 4. 설정 백업
echo "4️⃣ 설정 백업 중..."
sudo cp /etc/nginx/sites-available/da-website /etc/nginx/sites-available/da-website.backup.$(date +%Y%m%d_%H%M%S) 2>/dev/null || echo "   백업 스킵 (파일 없음)"
echo ""

# 5. 기본 설정 제거
echo "5️⃣ 기본 설정 제거 중..."
sudo rm -f /etc/nginx/sites-enabled/default
echo ""

# 6. 새로운 설정 생성 (HTTP와 HTTPS 모두 포함)
echo "6️⃣ 새로운 설정 생성 중..."
sudo tee /etc/nginx/sites-available/da-website > /dev/null <<'EOF'
# HTTP 서버 블록
server {
    listen 80;
    listen [::]:80;
    server_name daseong.com www.daseong.com;

    # Certbot 인증을 위한 설정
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

# HTTPS 서버 블록
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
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

# 7. 심볼릭 링크 확인 및 생성
echo "7️⃣ 심볼릭 링크 확인:"
sudo rm -f /etc/nginx/sites-enabled/da-website
sudo ln -sf /etc/nginx/sites-available/da-website /etc/nginx/sites-enabled/da-website
echo "   ✅ 심볼릭 링크 생성 완료"
echo ""

# 8. 설정 테스트
echo "8️⃣ Nginx 설정 테스트:"
if sudo nginx -t; then
    echo "   ✅ 설정이 올바릅니다"
else
    echo "   ❌ 설정에 오류가 있습니다"
    exit 1
fi
echo ""

# 9. Nginx 재시작
echo "9️⃣ Nginx 재시작 중..."
sudo systemctl reload nginx
if [ $? -eq 0 ]; then
    echo "   ✅ Nginx 재시작 완료"
else
    echo "   ⚠️  Nginx 재시작 실패, 강제 재시작 시도..."
    sudo systemctl restart nginx
fi
echo ""

# 10. 최종 테스트
echo "🔟 최종 테스트:"
sleep 3

echo "   HTTP 접속 테스트:"
HTTP_RESPONSE=$(curl -s -L http://127.0.0.1 2>/dev/null | head -c 200)
if echo "$HTTP_RESPONSE" | grep -q "<!doctype html"; then
    echo "   ✅ HTTP 성공!"
    echo "   응답: $(echo "$HTTP_RESPONSE" | head -c 100)..."
else
    echo "   ⚠️  HTTP 실패"
    echo "   응답: $HTTP_RESPONSE"
    curl -I http://127.0.0.1 2>/dev/null | head -5
fi
echo ""

echo "   HTTPS 접속 테스트:"
HTTPS_RESPONSE=$(curl -s -k -L https://127.0.0.1 2>/dev/null | head -c 200)
if echo "$HTTPS_RESPONSE" | grep -q "<!doctype html"; then
    echo "   ✅ HTTPS 성공!"
    echo "   응답: $(echo "$HTTPS_RESPONSE" | head -c 100)..."
else
    echo "   ⚠️  HTTPS 실패"
    echo "   응답: $HTTPS_RESPONSE"
    curl -I -k https://127.0.0.1 2>/dev/null | head -5
fi
echo ""

echo "✅ 완료!"
echo ""
echo "💡 이제 http://daseong.com 과 https://daseong.com 모두 작동해야 합니다"

