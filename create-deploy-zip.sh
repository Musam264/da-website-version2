#!/bin/bash

# 배포용 ZIP 파일 생성 스크립트

ZIP_NAME="da-website-deploy-$(date +%Y%m%d-%H%M%S).zip"

echo "📦 배포용 ZIP 파일 생성 중..."
echo ""

# 현재 디렉토리 확인
if [ ! -f "docker-compose.yml" ]; then
    echo "❌ 오류: docker-compose.yml을 찾을 수 없습니다."
    echo "프로젝트 루트 디렉토리에서 실행해주세요."
    exit 1
fi

# ZIP 파일 생성 (필요한 파일만 포함)
zip -r "$ZIP_NAME" . \
    -x "da_frontend/node_modules/*" \
    -x "da_frontend/build/*" \
    -x "da_server/__pycache__/*" \
    -x "*.git/*" \
    -x "*.log" \
    -x "*.env" \
    -x "*.zip" \
    -x ".DS_Store" \
    -x "*.swp" \
    -x "*.swo" \
    -x "*~" \
    > /dev/null 2>&1

if [ $? -eq 0 ]; then
    FILE_SIZE=$(du -h "$ZIP_NAME" | cut -f1)
    echo "✅ ZIP 파일 생성 완료: $ZIP_NAME"
    echo "📊 파일 크기: $FILE_SIZE"
    echo ""
    echo "📤 EC2에 업로드:"
    echo "   scp -i your-key.pem $ZIP_NAME ubuntu@your-ec2-ip:/opt/"
    echo ""
    echo "⚠️  주의: .env 파일은 EC2에서 직접 생성해야 합니다!"
else
    echo "❌ ZIP 파일 생성 실패"
    exit 1
fi

