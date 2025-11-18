#!/bin/bash

# EC2에서 Nginx 설정을 수정하는 스크립트
# daseong.com 접속 문제 해결용

echo "🔧 Nginx 설정 수정 중..."

# Nginx 설정 파일 백업
if [ -f "/etc/nginx/sites-available/da-website" ]; then
    echo "📦 기존 설정 백업 중..."
    sudo cp /etc/nginx/sites-available/da-website /etc/nginx/sites-available/da-website.backup.$(date +%Y%m%d_%H%M%S)
fi

# 새로운 설정 적용
sudo tee /etc/nginx/sites-available/da-website > /dev/null <<'EOF'
server {
    listen 80;
    server_name daseong.com www.daseong.com;

    # Certbot 인증을 위한 임시 설정
    location /.well-known/acme-challenge/ {
        root /var/www/html;
        try_files $uri =404;
    }

    # API 요청은 백엔드로 (먼저 매칭되어야 함)
    location /api/ {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Port $server_port;
    }

    # 프론트엔드로 프록시 (모든 다른 요청)
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Port $server_port;
        proxy_cache_bypass $http_upgrade;
        
        # 타임아웃 설정
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
EOF

# 설정 테스트
echo "🧪 Nginx 설정 테스트 중..."
if sudo nginx -t; then
    echo "✅ 설정이 올바릅니다."
    
    # Nginx 재시작
    echo "🔄 Nginx 재시작 중..."
    sudo systemctl reload nginx
    
    if sudo systemctl is-active --quiet nginx; then
        echo "✅ Nginx가 정상적으로 재시작되었습니다."
    else
        echo "⚠️  Nginx 재시작 실패. 상태 확인: sudo systemctl status nginx"
        exit 1
    fi
else
    echo "❌ Nginx 설정에 오류가 있습니다."
    echo "백업에서 복원하려면:"
    echo "  sudo cp /etc/nginx/sites-available/da-website.backup.* /etc/nginx/sites-available/da-website"
    exit 1
fi

# 연결 확인
echo ""
echo "🔍 서비스 연결 확인 중..."
echo "   프론트엔드 (포트 3000):"
if curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 | grep -q "200\|301\|302"; then
    echo "   ✅ 프론트엔드가 정상 작동 중입니다."
else
    echo "   ⚠️  프론트엔드 연결 실패."
    echo "   Docker Compose 확인: docker compose ps"
fi

echo "   백엔드 API (포트 8000):"
if curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/api/health | grep -q "200"; then
    echo "   ✅ 백엔드 API가 정상 작동 중입니다."
else
    echo "   ⚠️  백엔드 API 연결 실패."
    echo "   Docker Compose 확인: docker compose ps"
fi

echo ""
echo "✅ 설정 완료!"
echo "   이제 http://daseong.com 또는 https://daseong.com 으로 접속해보세요."

