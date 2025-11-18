#!/bin/bash

# 즉시 Nginx 설정 수정 및 테스트

echo "🔧 Nginx 설정 즉시 수정 중..."

# 현재 설정 백업
sudo cp /etc/nginx/sites-available/da-website /etc/nginx/sites-available/da-website.backup.$(date +%Y%m%d_%H%M%S)

# 새로운 설정 적용 (더 명확한 프록시 설정)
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
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Port $server_port;
        
        # 디버깅을 위한 로깅
        access_log /var/log/nginx/api_access.log;
        error_log /var/log/nginx/api_error.log;
    }

    # 프론트엔드로 프록시 (모든 다른 요청)
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host localhost;  # 프론트엔드 컨테이너의 server_name과 일치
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
        
        # 디버깅을 위한 로깅
        access_log /var/log/nginx/frontend_access.log;
        error_log /var/log/nginx/frontend_error.log;
    }
}
EOF

# 설정 테스트
echo "🧪 Nginx 설정 테스트..."
if sudo nginx -t; then
    echo "✅ 설정이 올바릅니다."
    
    # Nginx 재시작
    echo "🔄 Nginx 재시작 중..."
    sudo systemctl reload nginx
    
    sleep 2
    
    # 테스트
    echo ""
    echo "🧪 프록시 테스트:"
    echo "   프론트엔드 직접:"
    curl -s http://127.0.0.1:3000 | head -c 100
    echo ""
    echo ""
    echo "   Nginx를 통한 접속:"
    RESPONSE=$(curl -s http://127.0.0.1)
    echo "   응답 크기: $(echo "$RESPONSE" | wc -c) bytes"
    echo "   응답 시작: $(echo "$RESPONSE" | head -c 100)"
    echo ""
    
    if [ $(echo "$RESPONSE" | wc -c) -gt 1000 ]; then
        echo "✅ 프록시가 정상 작동합니다!"
    else
        echo "⚠️  프록시가 제대로 작동하지 않을 수 있습니다."
        echo "   응답 내용: $RESPONSE"
    fi
else
    echo "❌ 설정에 오류가 있습니다."
    exit 1
fi

echo ""
echo "✅ 완료!"
echo "   로그 확인:"
echo "   - sudo tail -f /var/log/nginx/frontend_access.log"
echo "   - sudo tail -f /var/log/nginx/frontend_error.log"

