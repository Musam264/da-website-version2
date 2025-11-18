#!/bin/bash

# daseong.com HTTPS 설정 스크립트
# EC2에서 실행하세요

set -e

echo "🔒 daseong.com HTTPS 설정을 시작합니다..."
echo ""

# 0. 필요한 디렉토리 생성
echo "📁 필요한 디렉토리 확인 및 생성 중..."
sudo mkdir -p /etc/nginx/sites-available
sudo mkdir -p /etc/nginx/sites-enabled
sudo mkdir -p /var/www/html
sudo mkdir -p /opt/da-website

# 프로젝트 디렉토리가 없으면 생성
if [ ! -d "/opt/da-website" ]; then
    echo "📁 프로젝트 디렉토리 생성: /opt/da-website"
    sudo mkdir -p /opt/da-website
    sudo chown $USER:$USER /opt/da-website
fi

# 1. Nginx 설치 확인 및 설치
if ! command -v nginx &> /dev/null; then
    echo "📦 Nginx 설치 중..."
    sudo apt update
    sudo apt install -y nginx
else
    echo "✅ Nginx가 이미 설치되어 있습니다."
fi

# 2. 기본 Nginx 설정 제거
echo "🧹 기본 Nginx 설정 제거 중..."
sudo rm -f /etc/nginx/sites-enabled/default

# 3. Nginx 설정 파일 생성
echo "📝 Nginx 설정 파일 생성 중..."
echo "   파일 경로: /etc/nginx/sites-available/da-website"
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
    }
}
EOF

# 설정 파일 생성 확인
if [ -f "/etc/nginx/sites-available/da-website" ]; then
    echo "✅ 설정 파일 생성 완료: /etc/nginx/sites-available/da-website"
else
    echo "❌ 설정 파일 생성 실패!"
    exit 1
fi

# 4. 설정 활성화
echo "🔗 Nginx 설정 활성화 중..."
echo "   심볼릭 링크 생성: /etc/nginx/sites-enabled/da-website"
sudo ln -sf /etc/nginx/sites-available/da-website /etc/nginx/sites-enabled/

# 심볼릭 링크 확인
if [ -L "/etc/nginx/sites-enabled/da-website" ]; then
    echo "✅ 심볼릭 링크 생성 완료: /etc/nginx/sites-enabled/da-website"
else
    echo "⚠️  심볼릭 링크 생성 실패 (계속 진행)"
fi

# 5. Nginx 설정 테스트 및 재시작
echo "🧪 Nginx 설정 테스트 중..."
if sudo nginx -t; then
    echo "✅ Nginx 설정이 올바릅니다."
    echo "🔄 Nginx 재시작 중..."
    sudo systemctl restart nginx
    sudo systemctl enable nginx
    
    # Nginx 상태 확인
    if sudo systemctl is-active --quiet nginx; then
        echo "✅ Nginx가 정상적으로 실행 중입니다."
    else
        echo "⚠️  Nginx 실행 상태를 확인하세요: sudo systemctl status nginx"
    fi
else
    echo "❌ Nginx 설정에 오류가 있습니다."
    echo "설정 파일을 확인하세요: sudo nginx -t"
    exit 1
fi

# 5-1. 프론트엔드와 백엔드 연결 확인
echo ""
echo "🔍 서비스 연결 확인 중..."
echo "   프론트엔드 (포트 3000):"
if curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 | grep -q "200\|301\|302"; then
    echo "   ✅ 프론트엔드가 정상 작동 중입니다."
else
    echo "   ⚠️  프론트엔드 연결 실패. Docker Compose가 실행 중인지 확인하세요."
    echo "   실행 명령: cd /opt/da-website && docker compose up -d"
fi

echo "   백엔드 API (포트 8000):"
if curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/api/health | grep -q "200"; then
    echo "   ✅ 백엔드 API가 정상 작동 중입니다."
else
    echo "   ⚠️  백엔드 API 연결 실패. Docker Compose가 실행 중인지 확인하세요."
fi

# 6. Certbot 설치 확인 및 설치
if ! command -v certbot &> /dev/null; then
    echo "📦 Certbot 설치 중..."
    sudo apt install -y certbot python3-certbot-nginx
else
    echo "✅ Certbot이 이미 설치되어 있습니다."
fi

# 7. DNS 확인
echo ""
echo "🌐 DNS 설정 확인 중..."
echo "daseong.com이 EC2 IP로 설정되어 있는지 확인하세요:"
echo ""
nslookup daseong.com || echo "⚠️  nslookup을 사용할 수 없습니다. dig를 시도합니다..."
dig +short daseong.com || echo "⚠️  DNS 확인 실패. 계속 진행합니다..."

echo ""
read -p "DNS가 올바르게 설정되었나요? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "⚠️  DNS 설정을 먼저 완료하세요:"
    echo "   A 레코드: daseong.com → EC2 Public IP"
    echo "   A 레코드: www.daseong.com → EC2 Public IP (선택사항)"
    exit 1
fi

# 8. SSL 인증서 발급
echo ""
echo "🔐 SSL 인증서 발급 중..."
echo "이메일 주소를 입력하세요 (인증서 만료 알림용):"
read -p "이메일: " email

# sudo certbot --nginx -d daseong.com -d www.daseong.com --email "$email" --agree-tos --non-interactive --redirect
sudo certbot certonly --nginx -d daseong.com -d www.daseong.com --expand --email "$email" --agree-tos --non-interactive


# 9. 자동 갱신 테스트
echo ""
echo "🔄 SSL 인증서 자동 갱신 테스트 중..."
sudo certbot renew --dry-run

# 10. 완료
echo ""
echo "✅ HTTPS 설정이 완료되었습니다!"
echo ""
echo "📋 접속 URL:"
echo "   - https://daseong.com"
echo "   - https://www.daseong.com"
echo ""
echo "📝 다음 단계:"
echo "   1. AWS 보안 그룹에서 포트 80, 443이 열려있는지 확인"
echo "   2. 브라우저에서 https://daseong.com 접속 테스트"
echo ""

