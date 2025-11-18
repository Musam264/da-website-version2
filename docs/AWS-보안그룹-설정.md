# AWS EC2 보안 그룹 설정 가이드

## 필수 포트 설정

현재 프로젝트에서 사용하는 포트:
- **프론트엔드**: 3000 (HTTP)
- **백엔드 API**: 8000 (HTTP)
- **MongoDB**: 27018 (외부 접근 불필요 - Docker 네트워크 내부 통신만)

## 보안 그룹 설정

### AWS Console에서 설정

1. **EC2 Console** → **Security Groups** → 해당 보안 그룹 선택
2. **Inbound rules** 탭 → **Edit inbound rules**

### 필수 규칙 추가

| Type | Protocol | Port Range | Source | 설명 |
|------|----------|------------|--------|------|
| SSH | TCP | 22 | 내 IP만 (예: `123.45.67.89/32`) | 서버 접속용 |
| Custom TCP | TCP | 3000 | `0.0.0.0/0` | 프론트엔드 (웹사이트) |
| Custom TCP | TCP | 8000 | `0.0.0.0/0` | 백엔드 API |

### 선택적 규칙 (HTTPS 사용 시)

| Type | Protocol | Port Range | Source | 설명 |
|------|----------|------------|--------|------|
| HTTPS | TCP | 443 | `0.0.0.0/0` | SSL/TLS (Nginx 리버스 프록시 사용 시) |
| HTTP | TCP | 80 | `0.0.0.0/0` | HTTP (Nginx 리버스 프록시 사용 시) |

### 보안 강화 옵션

**프로덕션 환경 권장:**
- **8000 포트**: 특정 IP만 허용하거나 로드밸런서만 허용
- **3000 포트**: CloudFront나 로드밸런서를 통해서만 접근하도록 설정

## AWS CLI로 설정

```bash
# 보안 그룹 ID 확인
aws ec2 describe-instances --instance-ids i-xxxxxxxxx

# SSH 포트 (내 IP만)
aws ec2 authorize-security-group-ingress \
  --group-id sg-xxxxxxxxx \
  --protocol tcp \
  --port 22 \
  --cidr YOUR_IP/32

# 프론트엔드 포트
aws ec2 authorize-security-group-ingress \
  --group-id sg-xxxxxxxxx \
  --protocol tcp \
  --port 3000 \
  --cidr 0.0.0.0/0

# 백엔드 API 포트
aws ec2 authorize-security-group-ingress \
  --group-id sg-xxxxxxxxx \
  --protocol tcp \
  --port 8000 \
  --cidr 0.0.0.0/0
```

## MongoDB 포트 (27018)는 열지 마세요!

⚠️ **중요**: MongoDB 포트(27018)는 보안 그룹에 추가하지 마세요.
- MongoDB는 Docker 네트워크 내부에서만 통신합니다
- 외부에 노출하면 보안 위험이 있습니다
- `docker-compose.yml`에서 `mongodb://mongodb:27017`로 내부 통신만 사용합니다

## 접속 URL

보안 그룹 설정 후:
- **프론트엔드**: http://your-ec2-ip:3000
- **백엔드 API**: http://your-ec2-ip:8000
- **API 문서**: http://your-ec2-ip:8000/docs

## Nginx 리버스 프록시 사용 시

Nginx를 사용하여 포트 80/443으로 접근하려면:
- 보안 그룹에 **80, 443 포트** 추가
- Nginx 설정에서 3000, 8000 포트로 프록시
- 이 경우 3000, 8000 포트는 외부에 노출하지 않아도 됩니다 (내부 통신만)

## 문제 해결

### 포트가 열려있는데 접속이 안 될 때

```bash
# EC2에서 포트 확인
sudo netstat -tulpn | grep LISTEN

# 방화벽 확인 (UFW 사용 시)
sudo ufw status

# 방화벽 허용 (필요시)
sudo ufw allow 3000/tcp
sudo ufw allow 8000/tcp
```

### 보안 그룹 규칙 확인

```bash
# AWS CLI로 확인
aws ec2 describe-security-groups --group-ids sg-xxxxxxxxx
```

