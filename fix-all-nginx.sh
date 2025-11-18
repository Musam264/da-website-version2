#!/bin/bash

# 모든 Nginx 설정 파일 확인 및 수정

echo "🔧 모든 Nginx 설정 확인 및 수정 중..."
echo ""

# 1. 모든 설정 파일 확인
echo "1️⃣ 모든 Nginx 설정 파일 확인:"
echo "   sites-available:"
sudo ls -la /etc/nginx/sites-available/
echo ""
echo "   sites-enabled:"
sudo ls -la /etc/nginx/sites-enabled/
echo ""

# 2. conf.d 디렉토리 확인 (Certbot이 여기에 설정을 추가할 수 있음)
echo "2️⃣ conf.d 디렉토리 확인:"
if [ -d "/etc/nginx/conf.d" ]; then
    echo "   conf.d 파일들:"
    sudo ls -la /etc/nginx/conf.d/
    echo ""
    echo "   conf.d 파일 내용:"
    for file in /etc/nginx/conf.d/*.conf; do
        if [ -f "$file" ]; then
            echo "   파일: $file"
            sudo cat "$file" | head -30
            echo "   ---"
        fi
    done
else
    echo "   ⚠️  conf.d 디렉토리가 없습니다"
fi
echo ""

# 3. 모든 활성화된 설정 파일의 전체 내용 확인
echo "3️⃣ 활성화된 설정 파일 전체 내용:"
for file in /etc/nginx/sites-enabled/*; do
    if [ -f "$file" ] && [ ! -L "$file" ]; then
        echo "   파일: $file"
        sudo cat "$file"
        echo "   =========="
    elif [ -L "$file" ]; then
        echo "   심볼릭 링크: $file -> $(readlink $file)"
        echo "   실제 파일 내용:"
        sudo cat "$(readlink $file)"
        echo "   =========="
    fi
done
echo ""

# 4. Certbot이 생성한 설정 파일 확인
echo "4️⃣ Certbot 관련 파일 확인:"
if [ -f "/etc/letsencrypt/renewal/daseong.com.conf" ]; then
    echo "   Certbot renewal 설정:"
    sudo cat /etc/letsencrypt/renewal/daseong.com.conf | grep -A 10 "server_name"
fi
echo ""

# 5. 현재 설정에서 리다이렉트 찾기
echo "5️⃣ 리다이렉트 설정 찾기:"
echo "   'return 301' 또는 'return 302' 검색:"
sudo grep -r "return 30" /etc/nginx/sites-enabled/ /etc/nginx/conf.d/ 2>/dev/null || echo "   리다이렉트 설정을 찾을 수 없습니다"
echo ""

# 6. 모든 설정 파일 백업
echo "6️⃣ 모든 설정 파일 백업:"
BACKUP_DIR="/tmp/nginx-backup-$(date +%Y%m%d_%H%M%S)"
sudo mkdir -p "$BACKUP_DIR"
sudo cp -r /etc/nginx/sites-available "$BACKUP_DIR/" 2>/dev/null
sudo cp -r /etc/nginx/sites-enabled "$BACKUP_DIR/" 2>/dev/null
sudo cp -r /etc/nginx/conf.d "$BACKUP_DIR/" 2>/dev/null
echo "   ✅ 백업 완료: $BACKUP_DIR"
echo ""

# 7. conf.d의 모든 설정 파일 제거 (Certbot이 생성했을 수 있음)
echo "7️⃣ conf.d의 모든 설정 파일 제거:"
for conf_file in /etc/nginx/conf.d/*.conf; do
    if [ -f "$conf_file" ]; then
        echo "   파일 발견: $conf_file"
        sudo mv "$conf_file" "${conf_file}.backup.$(date +%Y%m%d_%H%M%S)"
        echo "   ✅ 백업 후 제거: $conf_file"
    fi
done
echo "   ✅ conf.d 설정 파일 제거 완료"
echo ""

# 8. 올바른 설정 생성
echo "8️⃣ 올바른 설정 생성:"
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

    # SSL 인증서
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

# 9. 심볼릭 링크 확인
echo "9️⃣ 심볼릭 링크 확인:"
sudo rm -f /etc/nginx/sites-enabled/da-website
sudo ln -sf /etc/nginx/sites-available/da-website /etc/nginx/sites-enabled/da-website
echo "   ✅ 심볼릭 링크 생성 완료"
echo ""

# 10. 설정 테스트
echo "🔟 Nginx 설정 테스트:"
if sudo nginx -t; then
    echo "   ✅ 설정이 올바릅니다"
else
    echo "   ❌ 설정에 오류가 있습니다"
    exit 1
fi
echo ""

# 11. Nginx 재시작
echo "1️⃣1️⃣ Nginx 재시작:"
sudo systemctl restart nginx
sleep 2
if sudo systemctl is-active --quiet nginx; then
    echo "   ✅ Nginx 재시작 완료"
else
    echo "   ❌ Nginx 재시작 실패"
    sudo systemctl status nginx
    exit 1
fi
echo ""

# 12. 최종 테스트
echo "1️⃣2️⃣ 최종 테스트:"
sleep 2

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
echo "💡 백업 위치: $BACKUP_DIR"
echo "💡 이제 http://daseong.com 과 https://daseong.com 모두 작동해야 합니다"

