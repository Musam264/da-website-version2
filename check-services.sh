#!/bin/bash

# EC2에서 서비스 상태 확인 스크립트

echo "🔍 서비스 상태 확인 중..."
echo ""

# 1. Docker Compose 서비스 확인
echo "1️⃣ Docker Compose 서비스 상태:"
cd /opt/da-website 2>/dev/null || cd ~/da-website 2>/dev/null || echo "⚠️  프로젝트 디렉토리를 찾을 수 없습니다."
# docker compose와 docker-compose 둘 다 시도
if command -v docker-compose &> /dev/null; then
    docker-compose ps
elif docker compose version &> /dev/null; then
    docker compose ps
else
    echo "   ⚠️  Docker Compose를 찾을 수 없습니다."
    docker ps
fi
echo ""

# 2. 포트 확인
echo "2️⃣ 포트 사용 상태:"
echo "   포트 3000 (프론트엔드):"
if sudo netstat -tuln | grep -q ":3000 "; then
    echo "   ✅ 포트 3000이 열려있습니다."
    sudo netstat -tuln | grep ":3000 "
else
    echo "   ❌ 포트 3000이 열려있지 않습니다."
fi

echo "   포트 8000 (백엔드):"
if sudo netstat -tuln | grep -q ":8000 "; then
    echo "   ✅ 포트 8000이 열려있습니다."
    sudo netstat -tuln | grep ":8000 "
else
    echo "   ❌ 포트 8000이 열려있지 않습니다."
fi
echo ""

# 3. 서비스 연결 테스트
echo "3️⃣ 서비스 연결 테스트:"
echo "   프론트엔드 (localhost:3000):"
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 2>/dev/null || echo "000")
if [ "$FRONTEND_STATUS" = "200" ] || [ "$FRONTEND_STATUS" = "301" ] || [ "$FRONTEND_STATUS" = "302" ]; then
    echo "   ✅ 프론트엔드 응답: HTTP $FRONTEND_STATUS"
else
    echo "   ❌ 프론트엔드 응답 실패: HTTP $FRONTEND_STATUS"
fi

echo "   백엔드 API (localhost:8000/api/health):"
BACKEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/api/health 2>/dev/null || echo "000")
if [ "$BACKEND_STATUS" = "200" ]; then
    echo "   ✅ 백엔드 API 응답: HTTP $BACKEND_STATUS"
    curl -s http://localhost:8000/api/health | head -3
else
    echo "   ❌ 백엔드 API 응답 실패: HTTP $BACKEND_STATUS"
fi
echo ""

# 4. Nginx 상태 확인
echo "4️⃣ Nginx 상태:"
if sudo systemctl is-active --quiet nginx; then
    echo "   ✅ Nginx가 실행 중입니다."
else
    echo "   ❌ Nginx가 실행 중이 아닙니다."
fi

echo "   Nginx 설정 테스트:"
if sudo nginx -t 2>&1 | grep -q "successful"; then
    echo "   ✅ Nginx 설정이 올바릅니다."
else
    echo "   ❌ Nginx 설정에 오류가 있습니다:"
    sudo nginx -t
fi
echo ""

# 5. Nginx 에러 로그 (최근 10줄)
echo "5️⃣ Nginx 에러 로그 (최근 10줄):"
if [ -f "/var/log/nginx/error.log" ]; then
    sudo tail -10 /var/log/nginx/error.log
else
    echo "   ⚠️  에러 로그 파일을 찾을 수 없습니다."
fi
echo ""

# 6. Nginx 액세스 로그 (최근 5줄)
echo "6️⃣ Nginx 액세스 로그 (최근 5줄):"
if [ -f "/var/log/nginx/access.log" ]; then
    sudo tail -5 /var/log/nginx/access.log
else
    echo "   ⚠️  액세스 로그 파일을 찾을 수 없습니다."
fi
echo ""

# 7. 방화벽 확인
echo "7️⃣ 방화벽 상태:"
if command -v ufw &> /dev/null; then
    echo "   UFW 상태:"
    sudo ufw status
elif command -v firewall-cmd &> /dev/null; then
    echo "   firewalld 상태:"
    sudo firewall-cmd --list-all
else
    echo "   ⚠️  방화벽 도구를 찾을 수 없습니다."
fi
echo ""

echo "✅ 확인 완료!"
echo ""
echo "💡 문제 해결 팁:"
echo "   - Docker Compose가 실행 중이 아니면: docker compose up -d"
echo "   - Nginx를 재시작하려면: sudo systemctl restart nginx"
echo "   - Nginx 로그를 실시간으로 보려면: sudo tail -f /var/log/nginx/error.log"

