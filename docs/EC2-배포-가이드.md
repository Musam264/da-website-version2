# EC2 배포 가이드

## 1. EC2 인스턴스 준비

### 인스턴스 생성
1. AWS Console → EC2 → Launch Instance
2. **AMI**: Ubuntu 22.04 LTS (또는 Amazon Linux 2023)
3. **Instance Type**: t3.small 이상 (2GB RAM 권장)
4. **Key Pair**: 새로 생성하거나 기존 키 사용
5. **Security Group**: 
   - SSH (22): 내 IP만 허용
   - HTTP (80): 0.0.0.0/0
   - HTTPS (443): 0.0.0.0/0 (선택사항)
   - Custom TCP (8000): 0.0.0.0/0 (또는 로드밸런서만)

### 인스턴스 접속
```bash
ssh -i your-key.pem ubuntu@your-ec2-ip
```

## 2. EC2 초기 설정

### 필수 패키지 설치
```bash
# Ubuntu
sudo apt update
sudo apt install -y git docker.io docker-compose-plugin

# Docker 서비스 시작 및 자동 시작 설정
sudo systemctl start docker
sudo systemctl enable docker

# 현재 사용자를 docker 그룹에 추가 (sudo 없이 docker 사용)
sudo usermod -aG docker $USER
newgrp docker  # 또는 재로그인
```

### 프로젝트 디렉토리 생성
```bash
sudo mkdir -p /opt/da-website
sudo chown $USER:$USER /opt/da-website
cd /opt/da-website
```

### Git 저장소 클론
```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git .
# 또는
git clone git@github.com:YOUR_USERNAME/YOUR_REPO.git .
```

## 3. 환경 변수 설정

### .env 파일 생성
```bash
cd /opt/da-website/da_server
nano .env
```

`.env` 파일 내용:
```env
MONGODB_URI=mongodb://localhost:27017
DATABASE_NAME=da_website
JWT_SECRET_KEY=your-secret-key-here-change-in-production
```

### MongoDB 설정

#### 옵션 A: Docker Compose 사용 (권장)
`docker-compose.yml`에 MongoDB가 이미 포함되어 있으므로 추가 설정 불필요.

#### 옵션 B: 로컬 MongoDB 설치
```bash
# MongoDB 설치 (Ubuntu)
wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list
sudo apt update
sudo apt install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod
```

## 4. 초기 배포

### Docker Compose로 실행
```bash
cd /opt/da-website
docker-compose up -d --build
```

### 로그 확인
```bash
docker-compose logs -f
```

### 서비스 상태 확인
```bash
docker-compose ps
```

## 5. GitHub Actions 설정

### GitHub Secrets 추가
Repository → Settings → Secrets and variables → Actions

다음 secrets 추가:
- `EC2_HOST`: EC2 인스턴스의 Public IP 또는 DNS
- `EC2_USER`: `ubuntu` (Ubuntu AMI) 또는 `ec2-user` (Amazon Linux)
- `EC2_SSH_KEY`: EC2 Key Pair의 private key 내용

### SSH Key 설정
```bash
# 로컬에서
cat your-key.pem
# 내용을 복사하여 GitHub Secrets의 EC2_SSH_KEY에 붙여넣기
```

또는 GitHub Actions에서 사용할 전용 SSH 키 생성:
```bash
# EC2에서
ssh-keygen -t rsa -b 4096 -C "github-actions" -f ~/.ssh/github_actions
cat ~/.ssh/github_actions.pub >> ~/.ssh/authorized_keys

# private key 내용을 GitHub Secrets에 추가
cat ~/.ssh/github_actions
```

## 6. Nginx 리버스 프록시 설정 (선택사항)

포트 80으로 접근하려면 Nginx를 설정하세요.

### Nginx 설치
```bash
sudo apt install -y nginx
```

### Nginx 설정 파일 생성
```bash
sudo nano /etc/nginx/sites-available/da-website
```

설정 내용:
```nginx
server {
    listen 80;
    server_name your-domain.com;  # 또는 EC2 Public IP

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
sudo ln -s /etc/nginx/sites-available/da-website /etc/nginx/sites-enabled/
sudo nginx -t  # 설정 테스트
sudo systemctl restart nginx
sudo systemctl enable nginx
```

## 7. 방화벽 설정 (UFW)

```bash
sudo ufw allow 22/tcp   # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS (선택사항)
sudo ufw enable
```

## 8. 자동 재시작 설정

### systemd 서비스 생성 (선택사항)
```bash
sudo nano /etc/systemd/system/da-website.service
```

내용:
```ini
[Unit]
Description=DA Website Docker Compose
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/da-website
ExecStart=/usr/bin/docker compose up -d
ExecStop=/usr/bin/docker compose down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
```

활성화:
```bash
sudo systemctl daemon-reload
sudo systemctl enable da-website.service
sudo systemctl start da-website.service
```

## 9. 모니터링 및 로그

### 로그 확인
```bash
# 모든 서비스
docker-compose logs -f

# 특정 서비스
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f mongodb
```

### 리소스 사용량 확인
```bash
docker stats
```

### 디스크 공간 확인
```bash
df -h
docker system df
```

## 10. 문제 해결

### 포트 충돌
```bash
# 사용 중인 포트 확인
sudo netstat -tulpn | grep LISTEN

# 프로세스 종료
sudo kill -9 <PID>
```

### Docker 컨테이너 재시작
```bash
docker-compose restart
# 또는
docker-compose down && docker-compose up -d
```

### MongoDB 연결 문제
```bash
# MongoDB 컨테이너 로그 확인
docker-compose logs mongodb

# MongoDB 컨테이너 접속
docker exec -it da_mongodb mongosh
```

## 11. 보안 권장사항

1. **SSH 키 보안**: GitHub Secrets에 SSH 키 저장
2. **방화벽**: 필요한 포트만 열기
3. **정기 업데이트**: `sudo apt update && sudo apt upgrade`
4. **백업**: MongoDB 데이터 정기 백업
5. **HTTPS**: Let's Encrypt로 SSL 인증서 설정 (선택사항)

## 12. 비용 최적화

- **t3.micro/t3.small**: 개발/테스트용
- **예약 인스턴스**: 장기 운영 시 할인
- **스팟 인스턴스**: 비용 절감 (중단 가능한 경우)

## 접속 URL

배포 완료 후:
- **프론트엔드**: http://your-ec2-ip:3000
- **백엔드 API**: http://your-ec2-ip:8000
- **API 문서**: http://your-ec2-ip:8000/docs

Nginx 설정 시:
- **웹사이트**: http://your-domain.com (또는 http://your-ec2-ip)

