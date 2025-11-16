# FastAPI와 MongoDB 연결 가이드

#fastapi #mongodb #backend #database #setup

## 개요

FastAPI 애플리케이션에 MongoDB를 연결하는 과정을 정리한 문서입니다.

## 목차

- [[#의존성 추가]]
- [[#데이터베이스 모듈 생성]]
- [[#FastAPI 통합]]
- [[#환경 변수 설정]]
- [[#사용 예시]]
- [[#확인 방법]]

---

## 의존성 추가

### 파일: `pyproject.toml`

```toml
dependencies = [
    "fastapi>=0.121.1",
    "uvicorn>=0.38.0",
    "pymongo>=4.10.1",        # MongoDB 드라이버
    "python-dotenv>=1.0.0",   # 환경 변수 관리
]
```

### 설치 명령어

```bash
cd da_server
uv sync
```

---

## 데이터베이스 모듈 생성

### 파일: `database.py`

```python
from pymongo import MongoClient
from pymongo.database import Database
from pymongo.errors import ConnectionFailure
import os
from dotenv import load_dotenv

# 환경 변수 로드
load_dotenv()

# MongoDB 연결 설정
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "da_website")

# 전역 MongoDB 클라이언트 및 데이터베이스 인스턴스
_client: MongoClient = None
_database: Database = None


def connect_to_mongo():
    """MongoDB에 연결"""
    global _client, _database
    
    try:
        _client = MongoClient(
            MONGODB_URI,
            serverSelectionTimeoutMS=5000,  # 5초 타임아웃
        )
        # 연결 테스트
        _client.admin.command('ping')
        _database = _client[DATABASE_NAME]
        print(f"✅ MongoDB 연결 성공: {DATABASE_NAME}")
        return _database
    except ConnectionFailure as e:
        print(f"❌ MongoDB 연결 실패: {e}")
        raise


def get_database() -> Database:
    """데이터베이스 인스턴스 반환"""
    global _database
    if _database is None:
        connect_to_mongo()
    return _database


def close_mongo_connection():
    """MongoDB 연결 종료"""
    global _client
    if _client:
        _client.close()
        print("MongoDB 연결 종료")


def get_collection(collection_name: str):
    """컬렉션 반환"""
    db = get_database()
    return db[collection_name]
```

### 주요 함수 설명

- `connect_to_mongo()`: MongoDB 서버에 연결하고 데이터베이스 선택
- `get_database()`: 데이터베이스 인스턴스 반환 (싱글톤 패턴)
- `close_mongo_connection()`: 애플리케이션 종료 시 연결 해제
- `get_collection()`: 특정 컬렉션에 접근하는 헬퍼 함수

---

## FastAPI 통합

### 파일: `main.py`

#### 1. Import 추가

```python
from contextlib import asynccontextmanager
from database import connect_to_mongo, close_mongo_connection, get_database
```

#### 2. Lifespan 이벤트 추가

```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    """애플리케이션 시작/종료 시 실행"""
    # 시작 시 MongoDB 연결
    try:
        connect_to_mongo()
    except Exception as e:
        print(f"⚠️ MongoDB 연결 실패 (계속 진행): {e}")
    yield
    # 종료 시 MongoDB 연결 종료
    close_mongo_connection()

app = FastAPI(lifespan=lifespan)
```

#### 3. Health Check 엔드포인트 업데이트

```python
@app.get("/api/health")
def health_check():
    """서버 및 데이터베이스 상태 확인"""
    try:
        db = get_database()
        # MongoDB 연결 테스트
        db.admin.command('ping')
        return {
            "status": "ok",
            "message": "Server is running",
            "database": "connected"
        }
    except Exception as e:
        return {
            "status": "ok",
            "message": "Server is running",
            "database": "disconnected",
            "error": str(e)
        }
```

---

## 환경 변수 설정

### `.env` 파일 생성

`da_server` 디렉토리에 `.env` 파일을 생성하고 다음 내용을 추가:

#### 로컬 MongoDB 사용 시

```env
MONGODB_URI=mongodb://localhost:27017
DATABASE_NAME=da_website
ENV=development
```

#### MongoDB Atlas 사용 시

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/?retryWrites=true&w=majority
DATABASE_NAME=da_website
ENV=development
```

### 환경 변수 설명

- `MONGODB_URI`: MongoDB 연결 문자열
  - 로컬: `mongodb://localhost:27017`
  - Atlas: `mongodb+srv://username:password@cluster.mongodb.net/...`
- `DATABASE_NAME`: 사용할 데이터베이스 이름 (기본값: `da_website`)
- `ENV`: 환경 설정 (`development` 또는 `production`)

---

## 사용 예시

### 컬렉션 가져오기

```python
from database import get_collection

# 컬렉션 가져오기
users_collection = get_collection("users")
```

### 데이터 삽입

```python
# 단일 문서 삽입
user = {
    "name": "John Doe",
    "email": "john@example.com",
    "created_at": datetime.now()
}
result = users_collection.insert_one(user)
print(f"Inserted ID: {result.inserted_id}")
```

### 데이터 조회

```python
# 단일 문서 조회
user = users_collection.find_one({"email": "john@example.com"})

# 여러 문서 조회
all_users = list(users_collection.find({}))

# 조건부 조회
active_users = list(users_collection.find({"status": "active"}))
```

### 데이터 업데이트

```python
# 단일 문서 업데이트
users_collection.update_one(
    {"email": "john@example.com"},
    {"$set": {"status": "active"}}
)

# 여러 문서 업데이트
users_collection.update_many(
    {"status": "inactive"},
    {"$set": {"status": "active"}}
)
```

### 데이터 삭제

```python
# 단일 문서 삭제
users_collection.delete_one({"email": "john@example.com"})

# 여러 문서 삭제
users_collection.delete_many({"status": "inactive"})
```

### FastAPI 라우터에서 사용

```python
from fastapi import APIRouter
from database import get_collection

router = APIRouter(prefix="/api/users", tags=["users"])

@router.get("/")
def get_users():
    users_collection = get_collection("users")
    users = list(users_collection.find({}, {"_id": 0}))
    return {"users": users}

@router.post("/")
def create_user(user_data: dict):
    users_collection = get_collection("users")
    result = users_collection.insert_one(user_data)
    return {"id": str(result.inserted_id)}
```

---

## 확인 방법

### 1. 서버 시작 확인

서버를 시작하면 콘솔에 다음 메시지가 표시됩니다:

```
✅ MongoDB 연결 성공: da_website
```

### 2. Health Check 엔드포인트 확인

```bash
curl http://localhost:8000/api/health
```

**성공 응답:**
```json
{
  "status": "ok",
  "message": "Server is running",
  "database": "connected"
}
```

**실패 응답:**
```json
{
  "status": "ok",
  "message": "Server is running",
  "database": "disconnected",
  "error": "Connection error message"
}
```

### 3. MongoDB Compass에서 확인

MongoDB Compass를 사용하여 데이터베이스와 컬렉션을 시각적으로 확인할 수 있습니다.

---

## 트러블슈팅

### 연결 실패 시 확인 사항

- [ ] MongoDB 서버가 실행 중인지 확인
- [ ] `MONGODB_URI` 환경 변수가 올바른지 확인
- [ ] 방화벽 설정 확인 (특히 MongoDB Atlas 사용 시)
- [ ] 네트워크 연결 확인

### 일반적인 오류

#### `ConnectionFailure`

- MongoDB 서버가 실행되지 않음
- 잘못된 연결 문자열
- 네트워크 문제

#### `ServerSelectionTimeoutError`

- MongoDB 서버에 도달할 수 없음
- 타임아웃 설정이 너무 짧음

---

## 관련 파일

- [[database.py]]
- [[main.py]]
- [[pyproject.toml]]

---

## 참고 자료

- [PyMongo 공식 문서](https://pymongo.readthedocs.io/)
- [FastAPI Lifespan Events](https://fastapi.tiangolo.com/advanced/events/)
- [MongoDB Connection String](https://www.mongodb.com/docs/manual/reference/connection-string/)

---

## 태그

#fastapi #mongodb #database #backend #python #pymongo #setup #guide

