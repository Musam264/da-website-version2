#!/bin/bash

# Nginx 상태 확인 스크립트

echo "🔍 Nginx 상태 확인 중..."
echo ""

# 1. Nginx 프로세스 확인
echo "1️⃣ Nginx 프로세스 확인:"
if pgrep -x nginx > /dev/null; then
    echo "   ✅ Nginx 프로세스가 실행 중입니다"
    ps aux | grep nginx | grep -v grep
else
    echo "   ❌ Nginx 프로세스가 실행 중이 아닙니다"
fi
echo ""

# 2. Nginx 서비스 상태
echo "2️⃣ Nginx 서비스 상태:"
sudo systemctl status nginx --no-pager | head -15
echo ""

# 3. 포트 확인x
echo "3️⃣ 포트 사용 상태:"
echo "   포트 80:"
if sudo netstat -tuln | grep -q ":80 "; then
    echo "   ✅ 포트 80이 사용 중입니다"
    sudo netstat -tuln | grep ":80 "
else
    echo "   ❌ 포트 80이 사용되지 않습니다"
fi

echo "   포트 443:"
if sudo netstat -tuln | grep -q ":443 "; then
    echo "   ✅ 포트 443이 사용 중입니다"
    sudo netstat -tuln | grep ":443 "
else
    echo "   ❌ 포트 443이 사용되지 않습니다"
fi
echo ""

# 4. Nginx 에러 로그 확인
echo "4️⃣ Nginx 에러 로그 (최근 20줄):"
if [ -f "/var/log/nginx/error.log" ]; then
    sudo tail -20 /var/log/nginx/error.log
else
    echo "   ⚠️  에러 로그 파일을 찾을 수 없습니다"
fi
echo ""

# 5. Nginx 설정 파일 확인
echo "5️⃣ Nginx 메인 설정 파일 확인:"
if [ -f "/etc/nginx/nginx.conf" ]; then
    echo "   sites-enabled 포함 확인:"
    sudo grep -A 5 "include.*sites-enabled" /etc/nginx/nginx.conf || echo "   ⚠️  sites-enabled가 포함되지 않았습니다"
    echo ""
    echo "   conf.d 포함 확인:"
    sudo grep -A 5 "include.*conf.d" /etc/nginx/nginx.conf || echo "   ⚠️  conf.d가 포함되지 않았습니다"
else
    echo "   ❌ nginx.conf 파일을 찾을 수 없습니다"
fi
echo ""

# 6. Nginx 시작 시도
echo "6️⃣ Nginx 시작 시도:"
if ! sudo systemctl is-active --quiet nginx; then
    echo "   Nginx 시작 중..."
    sudo systemctl start nginx
    sleep 2
    if sudo systemctl is-active --quiet nginx; then
        echo "   ✅ Nginx 시작 성공"
    else
        echo "   ❌ Nginx 시작 실패"
        echo "   에러 로그:"
        sudo tail -10 /var/log/nginx/error.log
    fi
else
    echo "   ✅ Nginx가 이미 실행 중입니다"
fi
echo ""

# 7. 최종 테스트
echo "7️⃣ 최종 연결 테스트:"
sleep 1

echo "   HTTP (포트 80):"
if curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1 2>/dev/null | grep -q "200\|301\|302"; then
    echo "   ✅ HTTP 연결 성공"
    curl -s http://127.0.0.1 | head -c 100
    echo ""
else
    echo "   ❌ HTTP 연결 실패"
    curl -I http://127.0.0.1 2>/dev/null | head -3
fi

echo "   HTTPS (포트 443):"
if curl -s -k -o /dev/null -w "%{http_code}" https://127.0.0.1 2>/dev/null | grep -q "200\|301\|302"; then
    echo "   ✅ HTTPS 연결 성공"
    curl -s -k https://127.0.0.1 | head -c 100
    echo ""
else
    echo "   ❌ HTTPS 연결 실패"
    curl -I -k https://127.0.0.1 2>/dev/null | head -3
fi
echo ""

echo "✅ 확인 완료!"

