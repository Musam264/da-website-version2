from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from contextlib import asynccontextmanager
import os
from datetime import datetime
from database import connect_to_mongo, close_mongo_connection, get_database, get_collection
from models import SignupRequest, LoginRequest, TokenResponse, UserResponse
from auth import hash_password, verify_password, create_access_token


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

# 개발 환경과 프로덕션 환경 구분
is_production = os.getenv("ENV") == "production"

# CORS 설정
# 개발 환경: React 개발 서버 허용
# 프로덕션: CORS_ORIGINS 환경 변수가 설정된 경우에만 CORS 활성화 (분리 배포 시)
cors_origins_env = os.getenv("CORS_ORIGINS", "")
if not is_production:
    # 개발 환경: 로컬 개발 서버 허용
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
elif cors_origins_env:
    # 프로덕션 환경: 분리 배포 시 CORS 설정 (S3 + CloudFront)
    cors_origins = [origin.strip() for origin in cors_origins_env.split(",") if origin.strip()]
    if cors_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=cors_origins,
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )

# API 엔드포인트 (라우팅 순서상 먼저 정의해야 함)
@app.get("/api/")
def api_index():
    return {"details": "Hello, World!"}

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

@app.get("/api/db/collections")
def list_collections():
    """모든 컬렉션 목록 조회"""
    try:
        db = get_database()
        collections = db.list_collection_names()
        result = {}
        for col in collections:
            count = db[col].count_documents({})
            result[col] = {"count": count}
        return {
            "status": "ok",
            "collections": result
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e)
        }

@app.get("/api/db/collection/{collection_name}")
def get_collection_data(collection_name: str, limit: int = 10):
    """특정 컬렉션의 데이터 조회"""
    try:
        from database import get_collection
        from bson import ObjectId
        import json
        
        collection = get_collection(collection_name)
        documents = list(collection.find().limit(limit))
        
        # ObjectId를 문자열로 변환
        def convert_objectid(obj):
            if isinstance(obj, ObjectId):
                return str(obj)
            elif isinstance(obj, dict):
                return {k: convert_objectid(v) for k, v in obj.items()}
            elif isinstance(obj, list):
                return [convert_objectid(item) for item in obj]
            return obj
        
        documents = [convert_objectid(doc) for doc in documents]
        
        return {
            "status": "ok",
            "collection": collection_name,
            "count": len(documents),
            "data": documents
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e)
        }

@app.get("/api/contact/social-links")
def get_social_links():
    """소셜 링크 목록 조회"""
    try:
        from database import get_collection
        from bson import ObjectId
        
        collection = get_collection("social_links")
        # order 필드로 정렬
        links = list(collection.find().sort("order", 1))
        
        # ObjectId 제거 및 필요한 필드만 반환
        result = []
        for link in links:
            result.append({
                "href": link.get("href", ""),
                "label": link.get("label", ""),
            })
        
        return {
            "status": "ok",
            "data": result
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e),
            "data": []  # 에러 시 빈 배열 반환
        }

@app.get("/api/contact/email")
def get_contact_email():
    """연락처 이메일 조회"""
    try:
        from database import get_collection
        
        collection = get_collection("contact_info")
        # 가장 최근 데이터 하나만 가져오기
        contact = collection.find_one(sort=[("updated_at", -1)])
        
        if contact:
            return {
                "status": "ok",
                "email": contact.get("email", "")
            }
        else:
            return {
                "status": "ok",
                "email": ""  # 데이터가 없으면 빈 문자열
            }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e),
            "email": ""
        }

@app.get("/api/projects")
def get_projects():
    """프로젝트 목록 조회"""
    try:
        from database import get_collection
        from bson import ObjectId
        
        collection = get_collection("projects")
        # order 필드로 정렬 (없으면 created_at 기준)
        projects = list(collection.find().sort([("order", 1), ("created_at", -1)]))
        
        # ObjectId 제거 및 필요한 필드만 반환
        result = []
        for project in projects:
            result.append({
                "name": project.get("name", ""),
                "imageKey": project.get("imageKey", ""),  # 이미지 키 (musam, ctrlShf, navb)
                "descriptionKey": project.get("descriptionKey", ""),  # 번역 키
                "date": project.get("date", ""),
                "status": project.get("status", "offline"),  # online, offline, onHold
            })
        
        return {
            "status": "ok",
            "data": result
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e),
            "data": []  # 에러 시 빈 배열 반환
        }

@app.get("/api/writings")
def get_writings():
    """Writings 목록 조회"""
    try:
        from database import get_collection
        from bson import ObjectId
        
        collection = get_collection("writings")
        # order 필드로 정렬 (없으면 created_at 기준)
        writings = list(collection.find().sort([("order", 1), ("created_at", -1)]))
        
        # ObjectId 제거 및 필요한 필드만 반환
        result = []
        for writing in writings:
            result.append({
                "name": writing.get("name", ""),
                "descriptionKey": writing.get("descriptionKey", ""),  # 번역 키
                "status": writing.get("status", "offline"),  # online, offline, onHold
            })
        
        return {
            "status": "ok",
            "data": result
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e),
            "data": []  # 에러 시 빈 배열 반환
        }

@app.get("/api/works")
def get_works():
    """Works 목록 조회"""
    try:
        from database import get_collection
        from bson import ObjectId
        
        collection = get_collection("works")
        # order 필드로 정렬 (없으면 created_at 기준)
        works = list(collection.find().sort([("order", 1), ("created_at", -1)]))
        
        # ObjectId 제거 및 필요한 필드만 반환
        result = []
        for work in works:
            result.append({
                "name": work.get("name", ""),
                "imageKey": work.get("imageKey", ""),  # 이미지 키 (musam, ctrlShf, navb)
                "descriptionKey": work.get("descriptionKey", ""),  # 번역 키
                "date": work.get("date", ""),
                "status": work.get("status", "offline"),  # online, offline, onHold
            })
        
        return {
            "status": "ok",
            "data": result
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e),
            "data": []  # 에러 시 빈 배열 반환
        }

@app.post("/api/auth/signup", response_model=TokenResponse)
def signup(request: SignupRequest):
    """회원가입"""
    try:
        users_collection = get_collection("users")
        
        # ID 중복 확인
        existing_user_by_id = users_collection.find_one({"id": request.id})
        if existing_user_by_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="이미 사용 중인 ID입니다."
            )
        
        # 이메일 중복 확인
        existing_user_by_email = users_collection.find_one({"email": request.email})
        if existing_user_by_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="이미 사용 중인 이메일입니다."
            )
        
        # 비밀번호 해싱
        hashed_password = hash_password(request.password)
        
        # 사용자 생성
        user_data = {
            "id": request.id,
            "email": request.email,
            "password": hashed_password,
            "created_at": datetime.utcnow().isoformat() + "Z",
            "updated_at": datetime.utcnow().isoformat() + "Z"
        }
        
        result = users_collection.insert_one(user_data)
        
        # JWT 토큰 생성
        access_token = create_access_token(
            data={"sub": request.id, "email": request.email}
        )
        
        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            user_id=request.id,
            email=request.email
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"회원가입 중 오류가 발생했습니다: {str(e)}"
        )

@app.post("/api/auth/login", response_model=TokenResponse)
def login(request: LoginRequest):
    """로그인"""
    try:
        users_collection = get_collection("users")
        
        # ID 또는 이메일로 사용자 찾기
        user = users_collection.find_one({
            "$or": [
                {"id": request.email_or_id},
                {"email": request.email_or_id}
            ]
        })
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="이메일/아이디 또는 비밀번호가 올바르지 않습니다."
            )
        
        # 비밀번호 검증
        if not verify_password(request.password, user["password"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="이메일/아이디 또는 비밀번호가 올바르지 않습니다."
            )
        
        # JWT 토큰 생성
        access_token = create_access_token(
            data={"sub": user["id"], "email": user["email"]}
        )
        
        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            user_id=user["id"],
            email=user["email"]
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"로그인 중 오류가 발생했습니다: {str(e)}"
        )

# 프로덕션 환경: React 빌드 파일을 직접 서빙 (단일 서버 배포 시에만 사용)
# 주의: Docker Compose로 분리 배포 시에는 프론트엔드가 별도 컨테이너로 실행되므로
# 이 코드는 실행되지 않습니다. 프론트엔드는 포트 3000에서 별도로 서빙됩니다.
if is_production:
    # React 빌드 디렉토리 경로
    build_path = os.path.join(os.path.dirname(__file__), "..", "da_frontend", "build")
    static_path = os.path.join(build_path, "static")
    
    # React 빌드 디렉토리가 존재하는 경우에만 서빙 (단일 서버 배포 시)
    if os.path.exists(build_path) and os.path.exists(static_path):
        # React 빌드 디렉토리의 정적 파일 서빙 (CSS, JS, 이미지 등)
        app.mount("/static", StaticFiles(directory=static_path), name="static")
        
        # favicon, manifest 등 빌드 루트의 파일들도 서빙
        @app.get("/favicon.ico")
        async def favicon():
            favicon_path = os.path.join(build_path, "favicon.ico")
            if os.path.exists(favicon_path):
                return FileResponse(favicon_path)
        
        @app.get("/manifest.json")
        async def manifest():
            manifest_path = os.path.join(build_path, "manifest.json")
            if os.path.exists(manifest_path):
                return FileResponse(manifest_path)
        
        @app.get("/robots.txt")
        async def robots():
            robots_path = os.path.join(build_path, "robots.txt")
            if os.path.exists(robots_path):
                return FileResponse(robots_path)
        
        # React 라우팅을 위한 모든 경로를 index.html로 리다이렉트
        # API 경로는 위에서 이미 처리되므로 여기서는 React 앱만 처리
        @app.get("/{full_path:path}")
        async def serve_react_app(full_path: str):
            # API 경로는 제외
            if full_path.startswith("api/"):
                raise HTTPException(status_code=404, detail="API endpoint not found")
            
            index_path = os.path.join(build_path, "index.html")
            if os.path.exists(index_path):
                return FileResponse(index_path)
            # 빌드 파일이 없으면 API만 서빙 (프론트엔드는 별도 컨테이너에서 서빙)
            raise HTTPException(status_code=404, detail="Frontend is served on port 3000")