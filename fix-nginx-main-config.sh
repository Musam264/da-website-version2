#!/bin/bash

# Nginx 메인 설정 파일 수정 스크립트

echo "🔧 Nginx 메인 설정 파일 수정 중..."
echo ""

# 1. 현재 nginx.conf 확인
echo "1️⃣ 현재 nginx.conf 확인:"
if [ -f "/etc/nginx/nginx.conf" ]; then
    echo "   파일 내용 (http 블록 부분):"
    sudo grep -A 20 "http {" /etc/nginx/nginx.conf | head -25
else
    echo "   ❌ nginx.conf 파일을 찾을 수 없습니다"
    exit 1
fi
echo ""

# 2. 백업
echo "2️⃣ nginx.conf 백업:"
sudo cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.backup.$(date +%Y%m%d_%H%M%S)
echo "   ✅ 백업 완료"
echo ""

# 3. sites-enabled 포함 확인 및 추가
echo "3️⃣ sites-enabled 포함 확인:"
if sudo grep -q "include.*sites-enabled" /etc/nginx/nginx.conf; then
    echo "   ✅ sites-enabled가 이미 포함되어 있습니다"
else
    echo "   ⚠️  sites-enabled가 포함되지 않았습니다. 추가 중..."
    
    # http 블록 안에 sites-enabled 추가
    # conf.d 다음에 추가하는 것이 좋습니다
    sudo sed -i '/include \/etc\/nginx\/conf\.d\/\*\.conf;/a\    include /etc/nginx/sites-enabled/*;' /etc/nginx/nginx.conf
    
    if sudo grep -q "include.*sites-enabled" /etc/nginx/nginx.conf; then
        echo "   ✅ sites-enabled 추가 완료"
    else
        echo "   ❌ sites-enabled 추가 실패. 수동으로 추가해야 합니다"
        echo "   /etc/nginx/nginx.conf 파일의 http 블록 안에 다음을 추가하세요:"
        echo "   include /etc/nginx/sites-enabled/*;"
    fi
fi
echo ""

# 4. 수정된 설정 확인
echo "4️⃣ 수정된 설정 확인:"
sudo grep -A 5 "include.*conf.d" /etc/nginx/nginx.conf
sudo grep -A 2 "include.*sites-enabled" /etc/nginx/nginx.conf
echo ""

# 5. 설정 테스트
echo "5️⃣ Nginx 설정 테스트:"
if sudo nginx -t; then
    echo "   ✅ 설정이 올바릅니다"
else
    echo "   ❌ 설정에 오류가 있습니다"
    exit 1
fi
echo ""

# 6. Nginx 재시작
echo "6️⃣ Nginx 재시작:"
sudo systemctl restart nginx
sleep 2
if sudo systemctl is-active --quiet nginx; then
    echo "   ✅ Nginx 재시작 완료"
else
    echo "   ❌ Nginx 재시작 실패"
    sudo systemctl status nginx --no-pager | head -10
    exit 1
fi
echo ""

# 7. 포트 확인
echo "7️⃣ 포트 확인:"
sleep 1
if sudo netstat -tuln | grep -q ":80 "; then
    echo "   ✅ 포트 80이 열려있습니다"
    sudo netstat -tuln | grep ":80 "
else
    echo "   ⚠️  포트 80이 아직 열려있지 않습니다"
fi

if sudo netstat -tuln | grep -q ":443 "; then
    echo "   ✅ 포트 443이 열려있습니다"
    sudo netstat -tuln | grep ":443 "
else
    echo "   ⚠️  포트 443이 아직 열려있지 않습니다"
fi
echo ""

# 8. 최종 테스트
echo "8️⃣ 최종 테스트:"
sleep 2

echo "   HTTP 접속 테스트:"
HTTP_RESPONSE=$(curl -s -L http://127.0.0.1 2>/dev/null | head -c 200)
if echo "$HTTP_RESPONSE" | grep -q "<!doctype html"; then
    echo "   ✅ HTTP 성공!"
    echo "   응답: $(echo "$HTTP_RESPONSE" | head -c 100)..."
else
    echo "   ⚠️  HTTP 실패"
    echo "   응답: $HTTP_RESPONSE"
    curl -I http://127.0.0.1 2>/dev/null | head -3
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
    curl -I -k https://127.0.0.1 2>/dev/null | head -3
fi
echo ""

echo "✅ 완료!"

