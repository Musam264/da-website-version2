# HTTPS 설정 가이드 (Let's Encrypt + Nginx)

## 사전 요구사항

1. **도메인 이름 필요**: EC2 IP만으로는 SSL 인증서를 발급받을 수 없습니다
   - 예: `example.com`, `www.example.com`
   - 도메인을 EC2 IP로 A 레코드 설정 필요

2. **도메인 DNS 설정**
   ```
   A 레코드: example.com → EC2 Public IP
   A 레코드: www.example.com → EC2 Public IP (선택사항)
   ```

## 1단계: Nginx 설치 및 기본 설정

### Nginx 설치
```bash
sudo apt update
sudo apt install -y nginx
```

### 기본 HTTP 설정 (포트 80)
```bash
sudo nano /etc/nginx/sites-available/da-website
```

설정 내용:
```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;  # 도메인으로 변경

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

### 설정 활성화
```bash
# 기본 설정 비활성화
sudo rm /etc/nginx/sites-enabled/default

# 새 설정 활성화
sudo ln -s /etc/nginx/sites-available/da-website /etc/nginx/sites-enabled/

# 설정 테스트
sudo nginx -t

# Nginx 시작
sudo systemctl restart nginx
sudo systemctl enable nginx
```

## 2단계: Certbot 설치 및 SSL 인증서 발급

### Certbot 설치
```bash
sudo apt install -y certbot python3-certbot-nginx
```

### SSL 인증서 발급
```bash
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

인증서 발급 과정:
1. 이메일 주소 입력 (만료 알림용)
2. 이용 약관 동의
3. 이메일 공유 선택 (선택사항)
4. HTTP → HTTPS 리다이렉트 선택 (권장: 2번)

### 인증서 자동 갱신 테스트
```bash
# 테스트
sudo certbot renew --dry-run

# 자동 갱신 설정 확인 (기본적으로 설정됨)
sudo systemctl status certbot.timer
```

## 3단계: 보안 그룹 설정

AWS Console → EC2 → Security Groups에서:

| Type | Protocol | Port Range | Source | 설명 |
|------|----------|------------|--------|------|
| HTTP | TCP | 80 | `0.0.0.0/0` | HTTP (HTTPS 리다이렉트용) |
| HTTPS | TCP | 443 | `0.0.0.0/0` | HTTPS |
| SSH | TCP | 22 | 내 IP만 | 서버 접속 |

**참고**: Nginx를 사용하면 3000, 8000 포트는 외부에 노출하지 않아도 됩니다.

## 4단계: 방화벽 설정 (UFW)

```bash
# 기존 규칙 확인
sudo ufw status

# HTTP, HTTPS 허용
sudo ufw allow 'Nginx Full'
# 또는
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# 방화벽 활성화 (아직 안 했다면)
sudo ufw enable
```

## 5단계: Nginx 설정 확인

Certbot이 자동으로 Nginx 설정을 업데이트합니다. 확인:

```bash
sudo cat /etc/nginx/sites-available/da-website
```

예상되는 설정 (Certbot이 자동 생성):
```nginx
server {
    server_name your-domain.com www.your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        # ... 프록시 설정 ...
    }

    location /api/ {
        proxy_pass http://localhost:8000;
        # ... 프록시 설정 ...
    }

    listen 443 ssl; # managed by Certbot
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem; # managed by Certbot
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem; # managed by Certbot
    include /etc/letsencrypt/options-ssl-nginx.conf; # managed by Certbot
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem; # managed by Certbot
}

server {
    if ($host = www.your-domain.com) {
        return 301 https://$host$request_uri;
    } # managed by Certbot

    if ($host = your-domain.com) {
        return 301 https://$host$request_uri;
    } # managed by Certbot

    listen 80;
    server_name your-domain.com www.your-domain.com;
    return 404; # managed by Certbot
}
```

## 6단계: 접속 확인

- **HTTPS**: https://your-domain.com
- **HTTP**: http://your-domain.com (자동으로 HTTPS로 리다이렉트)

## 문제 해결

### DNS가 아직 전파되지 않았을 때
```bash
# DNS 확인
nslookup your-domain.com
dig your-domain.com

# DNS 전파 확인 (여러 DNS 서버에서 확인)
# https://www.whatsmydns.net/ 사용
```

### Certbot 인증 실패
- 도메인이 EC2 IP로 올바르게 설정되었는지 확인
- 포트 80이 열려있는지 확인
- 방화벽이 포트 80을 차단하지 않는지 확인

### Nginx 설정 오류
```bash
# 설정 테스트
sudo nginx -t

# Nginx 로그 확인
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log
```

### SSL 인증서 갱신
```bash
# 수동 갱신
sudo certbot renew

# 자동 갱신 확인
sudo systemctl list-timers | grep certbot
```

## 보안 강화 (선택사항)

### SSL 설정 강화
Certbot이 기본적으로 좋은 설정을 제공하지만, 추가로 강화할 수 있습니다:

```nginx
# /etc/nginx/sites-available/da-website의 server 블록에 추가
ssl_protocols TLSv1.2 TLSv1.3;
ssl_prefer_server_ciphers on;
ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
```

### HSTS (HTTP Strict Transport Security) 헤더 추가
```nginx
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
```

## 인증서 만료 알림

Let's Encrypt 인증서는 90일마다 갱신해야 합니다. Certbot이 자동으로 갱신하지만, 만료 전에 이메일로 알림을 받습니다.

수동 갱신:
```bash
sudo certbot renew
sudo systemctl reload nginx
```

## 참고사항

- **무료**: Let's Encrypt는 완전 무료입니다
- **자동 갱신**: Certbot이 자동으로 갱신합니다
- **도메인 필요**: IP 주소만으로는 SSL 인증서를 발급받을 수 없습니다
- **Rate Limit**: Let's Encrypt는 주간 50회 인증서 발급 제한이 있습니다

