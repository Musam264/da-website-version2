# AWS 배포 설정 가이드

## 사전 준비

### 1. AWS 리소스 생성

#### 옵션 1: 단일 서버 배포

1. **ECR (Elastic Container Registry) 리포지토리 생성**
   ```bash
   aws ecr create-repository --repository-name da-website --region ap-northeast-2
   ```

2. **ECS 클러스터 생성**
   ```bash
   aws ecs create-cluster --cluster-name da-website-cluster --region ap-northeast-2
   ```

3. **VPC 및 보안 그룹 설정**
   - VPC 생성 또는 기존 VPC 사용
   - 보안 그룹: 포트 8000 인바운드 허용

4. **Secrets Manager에 JWT_SECRET_KEY 저장**
   ```bash
   aws secretsmanager create-secret \
     --name da-website/jwt-secret \
     --secret-string "your-secret-key-here" \
     --region ap-northeast-2
   ```

5. **MongoDB 설정**
   - DocumentDB 클러스터 생성 또는
   - EC2에 MongoDB 설치 또는
   - MongoDB Atlas 사용

#### 옵션 2: 분리 배포

1. **S3 버킷 생성 (프론트엔드)**
   ```bash
   aws s3 mb s3://da-website-frontend --region ap-northeast-2
   aws s3 website s3://da-website-frontend \
     --index-document index.html \
     --error-document index.html
   ```

2. **CloudFront 배포 생성**
   - S3 버킷을 Origin으로 설정
   - Default Root Object: `index.html`
   - Error Pages: 404 → `/index.html` (React Router 지원)

3. **ECR 리포지토리 생성 (백엔드)**
   ```bash
   aws ecr create-repository --repository-name da-website-backend --region ap-northeast-2
   ```

4. **ECS 클러스터 및 서비스 생성**
   - 위와 동일

### 2. GitHub Secrets 설정

GitHub 저장소 → Settings → Secrets and variables → Actions에서 다음 secrets 추가:

#### 공통
- `AWS_ACCESS_KEY_ID`: AWS 액세스 키
- `AWS_SECRET_ACCESS_KEY`: AWS 시크릿 키

#### 옵션 1 (단일 서버)
- 추가 secrets 없음

#### 옵션 2 (분리 배포)
- `REACT_APP_API_URL`: 백엔드 API URL (예: `https://api.yourdomain.com`)
- `CLOUDFRONT_DISTRIBUTION_ID`: CloudFront 배포 ID

### 3. 코드 수정

#### 옵션 2 사용 시: CORS 설정 추가

`da_server/main.py`에 프로덕션 CORS 설정 추가:

```python
# 프로덕션 환경에서도 CORS 설정 (분리 배포 시)
if is_production:
    cors_origins = os.getenv("CORS_ORIGINS", "").split(",")
    if cors_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=cors_origins,
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )
```

### 4. Task Definition 파일 수정

`.aws/task-definition.json` 또는 `.aws/task-definition-backend.json` 파일에서:

1. `YOUR_ECR_REPOSITORY_URI`를 실제 ECR URI로 변경
2. `YOUR_ACCOUNT_ID`를 AWS 계정 ID로 변경
3. MongoDB URI 업데이트
4. Secrets Manager ARN 확인

### 5. 배포 실행

#### GitHub Actions 사용
- `main` 브랜치에 push하면 자동 배포
- 또는 Actions 탭에서 수동 실행

#### 수동 배포
```bash
# 옵션 1: 단일 서버
gh workflow run deploy-single-server.yml

# 옵션 2: 분리 배포
gh workflow run deploy-separated.yml
```

## 비용 예상 (서울 리전 기준)

### 옵션 1: 단일 서버
- ECS Fargate (0.25 vCPU, 0.5GB): 약 $10-15/월
- ECR: 거의 무료
- DocumentDB (t3.medium): 약 $50-70/월
- **총 예상: $60-85/월**

### 옵션 2: 분리 배포
- S3: 거의 무료 (GB당 $0.025)
- CloudFront: 첫 1TB 무료, 이후 GB당 $0.085
- ECS Fargate: 약 $10-15/월
- ECR: 거의 무료
- DocumentDB: 약 $50-70/월
- **총 예상: $60-85/월** (트래픽이 적으면 더 저렴)

## 추천 사항

**현재 프로젝트 규모라면:**
- ✅ **옵션 1 (단일 서버)** 추천
- 빠른 배포
- 간단한 관리
- 비용 효율적

**향후 확장 계획이 있다면:**
- ✅ **옵션 2 (분리 배포)** 추천
- 확장성
- 성능 최적화
- 프로덕션 모범 사례

