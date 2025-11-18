#!/bin/bash

# Nginx 프록시 테스트 스크립트

echo "🧪 Nginx 프록시 테스트"
echo ""

# 1. 직접 프론트엔드 접속
echo "1️⃣ 직접 프론트엔드 접속 (localhost:3000):"
echo "   응답 크기:"
curl -s http://localhost:3000 | wc -c
echo "   응답 첫 200자:"
curl -s http://localhost:3000 | head -c 200
echo ""
echo ""

# 2. Nginx를 통한 접속 (로컬에서)
echo "2️⃣ Nginx를 통한 접속 (localhost:80):"
echo "   응답 크기:"
curl -s http://localhost:80 | wc -c
echo "   응답 첫 200자:"
curl -s http://localhost:80 | head -c 200
echo ""
echo ""

# 3. Nginx를 통한 접속 (도메인으로)
echo "3️⃣ Nginx를 통한 접속 (daseong.com):"
echo "   응답 크기:"
curl -s http://daseong.com | wc -c
echo "   응답 내용:"
curl -s http://daseong.com
echo ""
echo ""

# 4. API 엔드포인트 테스트
echo "4️⃣ API 엔드포인트 테스트:"
echo "   직접 접속 (localhost:8000/api/):"
curl -s http://localhost:8000/api/
echo ""
echo "   Nginx를 통한 접속 (daseong.com/api/):"
curl -s http://daseong.com/api/
echo ""
echo ""

# 5. Nginx 설정에서 실제 프록시 확인
echo "5️⃣ Nginx 설정 확인:"
echo "   proxy_pass 설정:"
sudo grep -A 2 "location /" /etc/nginx/sites-available/da-website | grep proxy_pass
echo ""

# 6. 실제 요청 추적
echo "6️⃣ 실제 요청 추적 (Nginx 액세스 로그):"
echo "   최근 요청:"
sudo tail -3 /var/log/nginx/access.log
echo ""

