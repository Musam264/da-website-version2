#!/bin/bash

# 통합 배포 스크립트
# EC2에서 실행하여 전체 배포 환경을 설정합니다
# 사용법: ./deploy.sh [옵션]
#   --skip-ssl: SSL 인증서 발급 건너뛰기
#   --check-only: 설정만 확인하고 변경하지 않음

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 옵션 파싱
SKIP_SSL=false
CHECK_ONLY=false
DOMAIN="daseong.com"

while [[ $# -gt 0 ]]; do
    case $1 in
        --skip-ssl)
            SKIP_SSL=true
            shift
            ;;
        --check-only)
            CHECK_ONLY=true
            shift
            ;;
        *)
            echo "알 수 없는 옵션: $1"
            echo "사용법: $0 [--skip-ssl] [--check-only]"
            exit 1
            ;;
    esac
done

echo -e "${BLUE}🚀 통합 배포 스크립트${NC}"
echo -e "${BLUE}도메인: ${DOMAIN}${NC}"
echo ""

# ============================================
# 1. 사전 요구사항 확인
# ============================================
echo -e "${BLUE}1️⃣ 사전 요구사항 확인${NC}"

# 프로젝트 디렉토리 확인
PROJECT_DIR="/opt/da-website"
if [ ! -d "$PROJECT_DIR" ]; then
    echo -e "${YELLOW}   프로젝트 디렉토리 생성: $PROJECT_DIR${NC}"
    sudo mkdir -p "$PROJECT_DIR"
    sudo chown $USER:$USER "$PROJECT_DIR"
fi

# Docker 확인
if ! command -v docker &> /dev/null; then
    echo -e "${RED}   ❌ Docker가 설치되어 있지 않습니다.${NC}"
    exit 1
fi
echo -e "${GREEN}   ✅ Docker 설치 확인${NC}"

# Docker Compose 확인
if ! docker compose version &> /dev/null && ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}   ❌ Docker Compose가 설치되어 있지 않습니다.${NC}"
    exit 1
fi
echo -e "${GREEN}   ✅ Docker Compose 설치 확인${NC}"

echo ""

# ============================================
# 2. 필요한 디렉토리 생성
# ============================================
echo -e "${BLUE}2️⃣ 필요한 디렉토리 생성${NC}"
sudo mkdir -p /etc/nginx/sites-available
sudo mkdir -p /etc/nginx/sites-enabled
sudo mkdir -p /var/www/html
echo -e "${GREEN}   ✅ 디렉토리 생성 완료${NC}"
echo ""

# ============================================
# 3. Nginx 설치 및 확인
# ============================================
echo -e "${BLUE}3️⃣ Nginx 설치 확인${NC}"
if ! command -v nginx &> /dev/null; then
    if [ "$CHECK_ONLY" = true ]; then
        echo -e "${RED}   ❌ Nginx가 설치되어 있지 않습니다.${NC}"
        exit 1
    fi
    echo -e "${YELLOW}   Nginx 설치 중...${NC}"
    sudo apt update
    sudo apt install -y nginx
else
    echo -e "${GREEN}   ✅ Nginx가 이미 설치되어 있습니다.${NC}"
fi
echo ""

# ============================================
# 4. Nginx 메인 설정 파일 확인 및 수정
# ============================================
echo -e "${BLUE}4️⃣ Nginx 메인 설정 파일 확인${NC}"

if [ ! -f "/etc/nginx/nginx.conf" ]; then
    echo -e "${RED}   ❌ nginx.conf 파일을 찾을 수 없습니다.${NC}"
    exit 1
fi

# 백업
if [ "$CHECK_ONLY" = false ]; then
    sudo cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.backup.$(date +%Y%m%d_%H%M%S)
fi

# sites-enabled 포함 확인
if sudo grep -q "include.*sites-enabled" /etc/nginx/nginx.conf; then
    echo -e "${GREEN}   ✅ sites-enabled가 이미 포함되어 있습니다.${NC}"
else
    if [ "$CHECK_ONLY" = true ]; then
        echo -e "${RED}   ❌ sites-enabled가 포함되지 않았습니다.${NC}"
        exit 1
    fi
    echo -e "${YELLOW}   sites-enabled 추가 중...${NC}"
    sudo sed -i '/include \/etc\/nginx\/conf\.d\/\*\.conf;/a\    include /etc/nginx/sites-enabled/*;' /etc/nginx/nginx.conf
    
    if sudo grep -q "include.*sites-enabled" /etc/nginx/nginx.conf; then
        echo -e "${GREEN}   ✅ sites-enabled 추가 완료${NC}"
    else
        echo -e "${RED}   ❌ sites-enabled 추가 실패${NC}"
        exit 1
    fi
fi
echo ""

# ============================================
# 5. conf.d의 충돌 설정 파일 제거
# ============================================
echo -e "${BLUE}5️⃣ conf.d 충돌 설정 파일 확인${NC}"

CONFLICT_FOUND=false
for conf_file in /etc/nginx/conf.d/*.conf; do
    if [ -f "$conf_file" ]; then
        if sudo grep -q "server_name.*${DOMAIN}" "$conf_file" 2>/dev/null; then
            echo -e "${YELLOW}   충돌 파일 발견: $conf_file${NC}"
            CONFLICT_FOUND=true
            
            if [ "$CHECK_ONLY" = false ]; then
                BACKUP_NAME="${conf_file}.backup.$(date +%Y%m%d_%H%M%S)"
                sudo mv "$conf_file" "$BACKUP_NAME"
                echo -e "${GREEN}   ✅ 백업 후 제거: $conf_file → $BACKUP_NAME${NC}"
            fi
        fi
    fi
done

if [ "$CONFLICT_FOUND" = false ]; then
    echo -e "${GREEN}   ✅ 충돌 설정 파일 없음${NC}"
fi
echo ""

# ============================================
# 6. Nginx 사이트 설정 생성
# ============================================
echo -e "${BLUE}6️⃣ Nginx 사이트 설정 생성${NC}"

if [ "$CHECK_ONLY" = false ]; then
    # 기본 설정 제거
    sudo rm -f /etc/nginx/sites-enabled/default
    
    # 사이트 설정 파일 생성
    sudo tee /etc/nginx/sites-available/da-website > /dev/null <<EOF
# HTTP 서버 블록
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN} www.${DOMAIN};

    # Certbot 인증을 위한 설정
    location /.well-known/acme-challenge/ {
        root /var/www/html;
        try_files \$uri =404;
    }

    # API 요청은 백엔드로
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header X-Forwarded-Host \$host;
        proxy_set_header X-Forwarded-Port \$server_port;
        access_log /var/log/nginx/api_access.log;
        error_log /var/log/nginx/api_error.log;
    }

    # 프론트엔드로 프록시
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host localhost;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header X-Forwarded-Host \$host;
        proxy_set_header X-Forwarded-Port \$server_port;
        proxy_cache_bypass \$http_upgrade;
        
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
        
        access_log /var/log/nginx/frontend_access.log;
        error_log /var/log/nginx/frontend_error.log;
    }
}

# HTTPS 서버 블록 (SSL 인증서 발급 후 활성화됨)
EOF

    # 심볼릭 링크 생성
    sudo ln -sf /etc/nginx/sites-available/da-website /etc/nginx/sites-enabled/da-website
    echo -e "${GREEN}   ✅ 설정 파일 생성 완료${NC}"
else
    if [ -f "/etc/nginx/sites-available/da-website" ]; then
        echo -e "${GREEN}   ✅ 설정 파일 존재 확인${NC}"
    else
        echo -e "${RED}   ❌ 설정 파일이 없습니다.${NC}"
        exit 1
    fi
fi
echo ""

# ============================================
# 7. Nginx 설정 테스트 및 재시작
# ============================================
echo -e "${BLUE}7️⃣ Nginx 설정 테스트${NC}"

if sudo nginx -t 2>&1 | grep -q "successful"; then
    echo -e "${GREEN}   ✅ Nginx 설정이 올바릅니다.${NC}"
    
    if [ "$CHECK_ONLY" = false ]; then
        echo -e "${YELLOW}   Nginx 재시작 중...${NC}"
        sudo systemctl restart nginx
        sudo systemctl enable nginx
        
        sleep 2
        if sudo systemctl is-active --quiet nginx; then
            echo -e "${GREEN}   ✅ Nginx 재시작 완료${NC}"
        else
            echo -e "${RED}   ❌ Nginx 재시작 실패${NC}"
            sudo systemctl status nginx --no-pager | head -10
            exit 1
        fi
    fi
else
    echo -e "${RED}   ❌ Nginx 설정에 오류가 있습니다:${NC}"
    sudo nginx -t
    exit 1
fi
echo ""

# ============================================
# 8. Docker Compose 서비스 확인
# ============================================
echo -e "${BLUE}8️⃣ Docker Compose 서비스 확인${NC}"

cd "$PROJECT_DIR" 2>/dev/null || {
    echo -e "${YELLOW}   ⚠️  프로젝트 디렉토리를 찾을 수 없습니다: $PROJECT_DIR${NC}"
    echo -e "${YELLOW}   Docker Compose는 수동으로 실행해야 합니다.${NC}"
}

if [ -f "$PROJECT_DIR/docker-compose.yml" ]; then
    if docker compose ps 2>/dev/null | grep -q "Up"; then
        echo -e "${GREEN}   ✅ Docker Compose 서비스가 실행 중입니다.${NC}"
    else
        echo -e "${YELLOW}   ⚠️  Docker Compose 서비스가 실행 중이 아닙니다.${NC}"
        if [ "$CHECK_ONLY" = false ]; then
            echo -e "${YELLOW}   Docker Compose 시작 중...${NC}"
            cd "$PROJECT_DIR"
            docker compose up -d
            sleep 5
        fi
    fi
else
    echo -e "${YELLOW}   ⚠️  docker-compose.yml을 찾을 수 없습니다.${NC}"
fi
echo ""

# ============================================
# 9. 서비스 연결 확인
# ============================================
echo -e "${BLUE}9️⃣ 서비스 연결 확인${NC}"

# 프론트엔드 확인
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 2>/dev/null || echo "000")
if [ "$FRONTEND_STATUS" = "200" ] || [ "$FRONTEND_STATUS" = "301" ] || [ "$FRONTEND_STATUS" = "302" ]; then
    echo -e "${GREEN}   ✅ 프론트엔드 (포트 3000): HTTP $FRONTEND_STATUS${NC}"
else
    echo -e "${YELLOW}   ⚠️  프론트엔드 (포트 3000): HTTP $FRONTEND_STATUS${NC}"
fi

# 백엔드 확인
BACKEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/api/health 2>/dev/null || echo "000")
if [ "$BACKEND_STATUS" = "200" ]; then
    echo -e "${GREEN}   ✅ 백엔드 API (포트 8000): HTTP $BACKEND_STATUS${NC}"
else
    echo -e "${YELLOW}   ⚠️  백엔드 API (포트 8000): HTTP $BACKEND_STATUS${NC}"
fi

# 포트 확인
if sudo netstat -tuln | grep -q ":80 "; then
    echo -e "${GREEN}   ✅ 포트 80이 열려있습니다.${NC}"
else
    echo -e "${YELLOW}   ⚠️  포트 80이 열려있지 않습니다.${NC}"
fi

if sudo netstat -tuln | grep -q ":443 "; then
    echo -e "${GREEN}   ✅ 포트 443이 열려있습니다.${NC}"
else
    echo -e "${YELLOW}   ⚠️  포트 443이 열려있지 않습니다. (SSL 설정 후 활성화됨)${NC}"
fi
echo ""

# ============================================
# 10. SSL 인증서 설정 (선택적)
# ============================================
if [ "$SKIP_SSL" = false ] && [ "$CHECK_ONLY" = false ]; then
    echo -e "${BLUE}🔟 SSL 인증서 설정${NC}"
    
    # Certbot 설치 확인
    if ! command -v certbot &> /dev/null; then
        echo -e "${YELLOW}   Certbot 설치 중...${NC}"
        sudo apt install -y certbot python3-certbot-nginx
    else
        echo -e "${GREEN}   ✅ Certbot이 이미 설치되어 있습니다.${NC}"
    fi
    
    # DNS 확인
    echo ""
    echo -e "${YELLOW}   DNS 설정 확인 중...${NC}"
    DNS_IP=$(dig +short ${DOMAIN} | head -1)
    if [ -z "$DNS_IP" ]; then
        echo -e "${RED}   ❌ DNS 설정을 확인할 수 없습니다.${NC}"
        echo -e "${YELLOW}   계속 진행하시겠습니까? (y/n)${NC}"
        read -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    else
        echo -e "${GREEN}   ✅ DNS 확인: ${DOMAIN} → $DNS_IP${NC}"
    fi
    
    # SSL 인증서 발급 여부 확인
    if [ -f "/etc/letsencrypt/live/${DOMAIN}/fullchain.pem" ]; then
        echo -e "${GREEN}   ✅ SSL 인증서가 이미 발급되어 있습니다.${NC}"
        echo -e "${YELLOW}   인증서를 갱신하시겠습니까? (y/n)${NC}"
        read -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            echo -e "${YELLOW}   이메일 주소를 입력하세요:${NC}"
            read -p "   이메일: " email
            sudo certbot certonly --nginx -d ${DOMAIN} -d www.${DOMAIN} --expand --email "$email" --agree-tos --non-interactive
        fi
    else
        echo -e "${YELLOW}   SSL 인증서 발급 중...${NC}"
        echo -e "${YELLOW}   이메일 주소를 입력하세요 (인증서 만료 알림용):${NC}"
        read -p "   이메일: " email
        
        sudo certbot certonly --nginx -d ${DOMAIN} -d www.${DOMAIN} --expand --email "$email" --agree-tos --non-interactive
        
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}   ✅ SSL 인증서 발급 완료${NC}"
            
            # HTTPS 블록 추가
            echo -e "${YELLOW}   HTTPS 설정 추가 중...${NC}"
            sudo tee -a /etc/nginx/sites-available/da-website > /dev/null <<EOF

# HTTPS 서버 블록
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name ${DOMAIN} www.${DOMAIN};

    # SSL 인증서
    ssl_certificate /etc/letsencrypt/live/${DOMAIN}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${DOMAIN}/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    # API 요청은 백엔드로
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header X-Forwarded-Host \$host;
        proxy_set_header X-Forwarded-Port \$server_port;
        access_log /var/log/nginx/api_access.log;
        error_log /var/log/nginx/api_error.log;
    }

    # 프론트엔드로 프록시
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host localhost;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header X-Forwarded-Host \$host;
        proxy_set_header X-Forwarded-Port \$server_port;
        proxy_cache_bypass \$http_upgrade;
        
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
        
        access_log /var/log/nginx/frontend_access.log;
        error_log /var/log/nginx/frontend_error.log;
    }
}
EOF
            
            # Nginx 재시작
            if sudo nginx -t; then
                sudo systemctl reload nginx
                echo -e "${GREEN}   ✅ HTTPS 설정 완료${NC}"
            else
                echo -e "${RED}   ❌ HTTPS 설정에 오류가 있습니다.${NC}"
                sudo nginx -t
            fi
        else
            echo -e "${RED}   ❌ SSL 인증서 발급 실패${NC}"
        fi
    fi
    
    # 자동 갱신 테스트
    echo ""
    echo -e "${YELLOW}   SSL 인증서 자동 갱신 테스트 중...${NC}"
    sudo certbot renew --dry-run
    echo ""
fi

# ============================================
# 11. 최종 테스트
# ============================================
echo -e "${BLUE}1️⃣1️⃣ 최종 테스트${NC}"

sleep 2

# HTTP 테스트
HTTP_RESPONSE=$(curl -s -L http://127.0.0.1 2>/dev/null | head -c 200)
if echo "$HTTP_RESPONSE" | grep -q "<!doctype html"; then
    echo -e "${GREEN}   ✅ HTTP 접속 성공${NC}"
else
    echo -e "${YELLOW}   ⚠️  HTTP 접속 실패${NC}"
    curl -I http://127.0.0.1 2>/dev/null | head -3
fi

# HTTPS 테스트 (인증서가 있는 경우)
if [ -f "/etc/letsencrypt/live/${DOMAIN}/fullchain.pem" ]; then
    HTTPS_RESPONSE=$(curl -s -k -L https://127.0.0.1 2>/dev/null | head -c 200)
    if echo "$HTTPS_RESPONSE" | grep -q "<!doctype html"; then
        echo -e "${GREEN}   ✅ HTTPS 접속 성공${NC}"
    else
        echo -e "${YELLOW}   ⚠️  HTTPS 접속 실패${NC}"
        curl -I -k https://127.0.0.1 2>/dev/null | head -3
    fi
fi
echo ""

# ============================================
# 완료
# ============================================
echo -e "${GREEN}✅ 배포 설정 완료!${NC}"
echo ""
echo -e "${BLUE}📋 접속 URL:${NC}"
echo -e "   - http://${DOMAIN}"
if [ -f "/etc/letsencrypt/live/${DOMAIN}/fullchain.pem" ]; then
    echo -e "   - https://${DOMAIN}"
fi
echo ""
echo -e "${BLUE}📝 다음 단계:${NC}"
echo -e "   1. AWS 보안 그룹에서 포트 80, 443이 열려있는지 확인"
echo -e "   2. 브라우저에서 http://${DOMAIN} 접속 테스트"
if [ -f "/etc/letsencrypt/live/${DOMAIN}/fullchain.pem" ]; then
    echo -e "   3. 브라우저에서 https://${DOMAIN} 접속 테스트"
fi
echo ""
echo -e "${BLUE}💡 유용한 명령어:${NC}"
echo -e "   - 서비스 상태 확인: docker compose ps"
echo -e "   - Nginx 로그 확인: sudo tail -f /var/log/nginx/error.log"
echo -e "   - Nginx 재시작: sudo systemctl restart nginx"
echo ""

