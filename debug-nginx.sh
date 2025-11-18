#!/bin/bash

# Nginx 프록시 디버깅 스크립트

echo "🔍 Nginx 프록시 디버깅"
echo ""

# 1. 실제 응답 확인
echo "1️⃣ 실제 응답 확인:"
echo "   localhost:3000 직접 접속:"
RESPONSE_DIRECT=$(curl -s http://localhost:3000)
echo "   응답 크기: $(echo "$RESPONSE_DIRECT" | wc -c) bytes"
echo "   응답 시작: $(echo "$RESPONSE_DIRECT" | head -c 100)"
echo ""

echo "   Nginx를 통한 접속 (localhost):"
RESPONSE_NGINX=$(curl -s http://localhost)
echo "   응답 크기: $(echo "$RESPONSE_NGINX" | wc -c) bytes"
echo "   응답 내용: $RESPONSE_NGINX"
echo ""

# 2. Nginx 설정 확인
echo "2️⃣ Nginx 설정 확인:"
echo "   활성화된 설정 파일:"
sudo ls -la /etc/nginx/sites-enabled/
echo ""
echo "   da-website 설정 내용:"
sudo cat /etc/nginx/sites-available/da-website
echo ""

# 3. Nginx가 실제로 어떤 서버로 프록시하는지 확인
echo "3️⃣ 프록시 대상 확인:"
echo "   location / 블록:"
sudo grep -A 10 "location / {" /etc/nginx/sites-available/da-website | head -12
echo ""

# 4. 프론트엔드 컨테이너 로그 확인
echo "4️⃣ 프론트엔드 컨테이너 로그 (최근 10줄):"
if command -v docker-compose &> /dev/null; then
    cd /opt/da-website && docker-compose logs --tail=10 frontend 2>/dev/null || echo "   ⚠️  로그를 가져올 수 없습니다."
elif docker compose version &> /dev/null 2>&1; then
    cd /opt/da-website && docker compose logs --tail=10 frontend 2>/dev/null || echo "   ⚠️  로그를 가져올 수 없습니다."
else
    docker logs da_frontend --tail=10 2>/dev/null || echo "   ⚠️  컨테이너를 찾을 수 없습니다."
fi
echo ""

# 5. 헤더 확인
echo "5️⃣ 응답 헤더 확인:"
echo "   localhost:3000 헤더:"
curl -I http://localhost:3000 2>/dev/null | head -5
echo ""
echo "   Nginx를 통한 헤더:"
curl -I http://localhost 2>/dev/null | head -5
echo ""

# 6. Nginx 에러 로그 실시간 확인 안내
echo "6️⃣ 실시간 디버깅 방법:"
echo "   터미널 1에서 실행: sudo tail -f /var/log/nginx/error.log"
echo "   터미널 2에서 실행: sudo tail -f /var/log/nginx/access.log"
echo "   터미널 3에서 실행: curl -v http://localhost"
echo ""

