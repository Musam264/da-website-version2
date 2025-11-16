# Docker 실행 가이드

이 프로젝트를 Docker로 실행하는 방법입니다.

## 사전 요구사항

- Docker Desktop 설치 및 실행 중
- Docker Compose 설치 (Docker Desktop에 포함됨)

## 빠른 시작

### 1. 환경 변수 설정 (선택사항)

`.env` 파일을 생성하여 JWT Secret Key를 설정할 수 있습니다:

```bash
cp .env.example .env
# .env 파일을 열어서 JWT_SECRET_KEY를 변경하세요
```

### 2. Docker Compose로 전체 스택 실행

```bash
docker-compose up -d
```

이 명령어는 다음 서비스들을 시작합니다:
- **MongoDB** (포트 27018 - 로컬 MongoDB와 충돌 방지)
- **FastAPI 백엔드** (포트 8000)
- **React 프론트엔드** (포트 3000)

### 3. 접속

- **프론트엔드**: http://localhost:3000
- **백엔드 API**: http://localhost:8000
- **API 문서**: http://localhost:8000/docs

## 유용한 명령어

### 로그 확인
```bash
# 모든 서비스 로그
docker-compose logs -f

# 특정 서비스 로그
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f mongodb
```

### 서비스 중지
```bash
docker-compose down
```

### 서비스 중지 및 볼륨 삭제 (데이터 삭제)
```bash
docker-compose down -v
```

### 재빌드
```bash
# 코드 변경 후 재빌드
docker-compose up -d --build
```

### 특정 서비스만 재빌드
```bash
docker-compose up -d --build backend
docker-compose up -d --build frontend
```

## 개발 모드

개발 중 코드 변경을 즉시 반영하려면 `docker-compose.yml`의 volumes 섹션 주석을 해제하세요:

```yaml
volumes:
  - ./da_server:/app  # 주석 해제
```

그리고 백엔드 Dockerfile의 CMD를 다음과 같이 변경:

```dockerfile
CMD ["uv", "run", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
```

## 데이터베이스 초기화

MongoDB 컨테이너에 접속하여 데이터를 초기화할 수 있습니다:

```bash
# MongoDB 컨테이너 접속
docker exec -it da_mongodb mongosh

# 또는 seed_data.py 실행
docker exec -it da_backend uv run python seed_data.py
```

## 문제 해결

### 포트 충돌
포트가 이미 사용 중인 경우 `docker-compose.yml`에서 포트를 변경하세요.

### MongoDB 연결 실패
MongoDB가 완전히 시작될 때까지 기다려야 합니다. `depends_on`의 `condition: service_healthy`가 이를 보장합니다.

### 빌드 실패
캐시를 지우고 다시 빌드:
```bash
docker-compose build --no-cache
docker-compose up -d
```

