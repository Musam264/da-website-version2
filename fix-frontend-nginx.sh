#!/bin/bash

# 프론트엔드 컨테이너의 Nginx 설정 수정 스크립트
# EC2에서 실행하세요

echo "🔧 프론트엔드 컨테이너 Nginx 설정 수정 중..."

# 1. 현재 실행 중인 컨테이너 확인
echo "1️⃣ 실행 중인 컨테이너 확인:"
if command -v docker-compose &> /dev/null; then
    cd /opt/da-website && docker-compose ps
elif docker compose version &> /dev/null 2>&1; then
    cd /opt/da-website && docker compose ps
else
    docker ps | grep frontend
fi
echo ""

# 2. 프론트엔드 컨테이너 내부의 Nginx 설정 확인
echo "2️⃣ 현재 Nginx 설정 확인:"
docker exec da_frontend cat /etc/nginx/conf.d/default.conf 2>/dev/null || echo "⚠️  컨테이너를 찾을 수 없습니다."
echo ""

# 3. 방법 1: 컨테이너 내부에서 직접 수정 (임시)
echo "3️⃣ 방법 1: 컨테이너 내부에서 직접 수정 (임시 해결책):"
docker exec da_frontend sed -i 's/server_name localhost;/server_name _;/' /etc/nginx/conf.d/default.conf 2>/dev/null
if [ $? -eq 0 ]; then
    echo "✅ 설정 파일 수정 완료"
    docker exec da_frontend nginx -s reload 2>/dev/null
    echo "✅ Nginx 재시작 완료"
else
    echo "⚠️  컨테이너 내부 수정 실패. 컨테이너를 재빌드해야 합니다."
fi
echo ""

# 4. 방법 2: 컨테이너 재빌드 (영구 해결책)
echo "4️⃣ 방법 2: 컨테이너 재빌드 (영구 해결책):"
echo "   로컬에서 nginx.conf 파일을 수정한 후:"
echo "   cd /opt/da-website"
if command -v docker-compose &> /dev/null; then
    echo "   docker-compose build frontend"
    echo "   docker-compose up -d frontend"
elif docker compose version &> /dev/null 2>&1; then
    echo "   docker compose build frontend"
    echo "   docker compose up -d frontend"
else
    echo "   docker build -t da-frontend ./da_frontend"
    echo "   docker-compose up -d frontend"
fi
echo ""

# 5. 테스트
echo "5️⃣ 테스트:"
sleep 2
RESPONSE=$(curl -s http://127.0.0.1:3000 | head -c 100)
if [ -n "$RESPONSE" ]; then
    echo "   ✅ 프론트엔드 응답: $RESPONSE"
else
    echo "   ⚠️  프론트엔드 응답 없음"
fi

echo ""
echo "✅ 완료!"
echo ""
echo "💡 참고:"
echo "   - 임시 해결책은 컨테이너 재시작 시 사라집니다"
echo "   - 영구 해결을 위해서는 nginx.conf 파일을 수정하고 컨테이너를 재빌드하세요"

