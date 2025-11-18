#!/bin/bash

# 301 리다이렉트 문제 해결 스크립트

echo "🔧 301 리다이렉트 문제 해결 중..."
echo ""

# 1. 프론트엔드 컨테이너 확인
echo "1️⃣ 프론트엔드 컨테이너 확인:"
CONTAINER_NAME=$(docker ps --format "{{.Names}}" | grep frontend | head -1)
if [ -z "$CONTAINER_NAME" ]; then
    echo "❌ 프론트엔드 컨테이너를 찾을 수 없습니다."
    echo "   실행 중인 컨테이너:"
    docker ps
    exit 1
fi
echo "   ✅ 컨테이너 발견: $CONTAINER_NAME"
echo ""

# 2. 현재 Nginx 설정 확인
echo "2️⃣ 현재 Nginx 설정 확인:"
docker exec $CONTAINER_NAME cat /etc/nginx/conf.d/default.conf | grep -A 2 "server_name"
echo ""

# 3. Nginx 설정 수정
echo "3️⃣ Nginx 설정 수정 중..."
docker exec $CONTAINER_NAME sed -i 's/server_name localhost;/server_name _;/' /etc/nginx/conf.d/default.conf
if [ $? -eq 0 ]; then
    echo "   ✅ 설정 파일 수정 완료"
else
    echo "   ❌ 설정 파일 수정 실패"
    exit 1
fi

# 4. 수정 확인
echo "4️⃣ 수정된 설정 확인:"
docker exec $CONTAINER_NAME cat /etc/nginx/conf.d/default.conf | grep -A 2 "server_name"
echo ""

# 5. Nginx 설정 테스트
echo "5️⃣ Nginx 설정 테스트:"
docker exec $CONTAINER_NAME nginx -t
if [ $? -eq 0 ]; then
    echo "   ✅ Nginx 설정이 올바릅니다"
else
    echo "   ❌ Nginx 설정에 오류가 있습니다"
    exit 1
fi
echo ""

# 6. Nginx 재시작
echo "6️⃣ Nginx 재시작 중..."
docker exec $CONTAINER_NAME nginx -s reload
if [ $? -eq 0 ]; then
    echo "   ✅ Nginx 재시작 완료"
else
    echo "   ⚠️  Nginx 재시작 실패, 컨테이너 재시작 시도..."
    docker restart $CONTAINER_NAME
    sleep 3
fi
echo ""

# 7. EC2 Nginx 설정 확인 및 수정
echo "7️⃣ EC2 Nginx 설정 확인:"
if grep -q "proxy_set_header Host localhost" /etc/nginx/sites-available/da-website 2>/dev/null; then
    echo "   ✅ EC2 Nginx 설정이 올바릅니다"
else
    echo "   ⚠️  EC2 Nginx 설정 수정 필요"
    echo "   fix-nginx-immediate.sh를 실행하세요"
fi
echo ""

# 8. 테스트
echo "8️⃣ 테스트 중..."
sleep 2

echo "   프론트엔드 직접 접속 (localhost:3000):"
RESPONSE_DIRECT=$(curl -s http://127.0.0.1:3000 | head -c 100)
echo "   응답: $RESPONSE_DIRECT"
echo ""

echo "   EC2 Nginx를 통한 접속 (localhost):"
RESPONSE_NGINX=$(curl -s -L http://127.0.0.1 | head -c 100)
if echo "$RESPONSE_NGINX" | grep -q "<!doctype html"; then
    echo "   ✅ 성공! React HTML이 반환되었습니다"
    echo "   응답: $RESPONSE_NGINX"
else
    echo "   ⚠️  여전히 문제가 있습니다"
    echo "   응답: $RESPONSE_NGINX"
    echo ""
    echo "   추가 확인:"
    curl -I http://127.0.0.1:3000
    echo ""
    curl -I http://127.0.0.1
fi
echo ""

echo "✅ 완료!"
echo ""
echo "💡 브라우저에서 http://daseong.com 또는 https://daseong.com 으로 접속해보세요"

