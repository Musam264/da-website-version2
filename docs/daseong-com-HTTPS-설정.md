# daseong.com HTTPS 설정 가이드

## 사전 준비사항

### 1. DNS 설정 확인
도메인 `daseong.com`이 EC2 Public IP로 설정되어 있어야 합니다.

**DNS 레코드 설정:**
```
A 레코드: daseong.com → EC2 Public IP
A 레코드: www.daseong.com → EC2 Public IP (선택사항, 권장)
```

**DNS 확인 방법:**
```bash
# EC2에서 실행
nslookup daseong.com
# 또는
dig daseong.com
```

### 2. 보안 그룹 설정
AWS Console → EC2 → Security Groups에서 다음 포트를 열어야 합니다:

| Type | Protocol | Port | Source | 설명 |
|------|----------|------|--------|------|
| HTTP | TCP | 80 | `0.0.0.0/0` | HTTP (HTTPS 리다이렉트용) |
| HTTPS | TCP | 443 | `0.0.0.0/0` | HTTPS |
| SSH | TCP | 22 | 내 IP만 | 서버 접속 |

## 자동 설정 스크립트 사용 (권장)

### EC2에서 실행
```bash
# 프로젝트 디렉토리로 이동
cd /opt/da-website

# 스크립트 실행
./daseong-com-https-setup.sh
```

스크립트가 자동으로:
1. Nginx 설치
2. Nginx 설정 파일 생성
3. Certbot 설치
4. SSL 인증서 발급
5. 자동 갱신 설정

## 수동 설정 방법

### 1단계: Nginx 설치
```bash
sudo apt update
sudo apt install -y nginx
```

### 2단계: Nginx 설정 파일 생성
```bash
sudo nano /etc/nginx/sites-available/da-website
```

다음 내용 입력:
```nginx
server {
    listen 80;
    server_name daseong.com www.daseong.com;

    # 프론트엔드로 프록시
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # API 요청은 백엔드로
    location /api/ {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 3단계: 설정 활성화
```bash
# 기본 설정 제거
sudo rm /etc/nginx/sites-enabled/default

# 새 설정 활성화
sudo ln -s /etc/nginx/sites-available/da-website /etc/nginx/sites-enabled/

# 설정 테스트
sudo nginx -t

# Nginx 재시작
sudo systemctl restart nginx
sudo systemctl enable nginx
```

### 4단계: Certbot 설치
```bash
sudo apt install -y certbot python3-certbot-nginx
```

### 5단계: SSL 인증서 발급
```bash
sudo certbot --nginx -d daseong.com -d www.daseong.com
```

인증서 발급 과정:
1. 이메일 주소 입력 (만료 알림용)
2. 이용 약관 동의 (A)
3. 이메일 공유 선택 (Y 또는 N)
4. HTTP → HTTPS 리다이렉트 선택 (2번 권장)

### 6단계: 자동 갱신 테스트
```bash
sudo certbot renew --dry-run
```

## 설정 확인

### Nginx 설정 확인
```bash
sudo nginx -t
```

### SSL 인증서 확인
```bash
sudo certbot certificates
```

### 접속 테스트
- **HTTPS**: https://daseong.com
- **HTTP**: http://daseong.com (자동으로 HTTPS로 리다이렉트)

## 방화벽 설정 (UFW)

```bash
# HTTP, HTTPS 허용
sudo ufw allow 'Nginx Full'

# 또는 개별적으로
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# 방화벽 상태 확인
sudo ufw status
```

## 문제 해결

### DNS가 아직 전파되지 않았을 때
```bash
# DNS 확인
nslookup daseong.com
dig daseong.com

# 온라인 도구 사용
# https://www.whatsmydns.net/#A/daseong.com
```

### Certbot 인증 실패
- 도메인이 EC2 IP로 올바르게 설정되었는지 확인
- 포트 80이 열려있는지 확인
- 방화벽이 포트 80을 차단하지 않는지 확인
- Nginx가 실행 중인지 확인: `sudo systemctl status nginx`

### Nginx 오류
```bash
# 설정 테스트
sudo nginx -t

# 로그 확인
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log
```

### Docker 컨테이너와 포트 충돌
Nginx가 포트 80, 443을 사용하므로:
- Docker Compose의 프론트엔드는 포트 3000에서 계속 실행
- Nginx가 포트 80/443에서 프록시 역할

## 인증서 갱신

Let's Encrypt 인증서는 90일마다 갱신해야 합니다. Certbot이 자동으로 갱신하지만, 수동으로도 가능합니다:

```bash
# 수동 갱신
sudo certbot renew

# Nginx 재시작
sudo systemctl reload nginx
```

## 보안 강화 (선택사항)

### HSTS 헤더 추가
```bash
sudo nano /etc/nginx/sites-available/da-website
```

HTTPS server 블록에 추가:
```nginx
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
```

설정 적용:
```bash
sudo nginx -t
sudo systemctl reload nginx
```

## 완료 후 확인사항

- [ ] https://daseong.com 접속 가능
- [ ] http://daseong.com → https://daseong.com 자동 리다이렉트
- [ ] 브라우저에서 SSL 인증서 확인 (자물쇠 아이콘)
- [ ] API 요청이 정상 작동하는지 확인
- [ ] 자동 갱신 설정 확인: `sudo systemctl status certbot.timer`

