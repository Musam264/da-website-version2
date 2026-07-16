"""
Vercel Serverless Function - FastAPI 앱
기존 da_server/main.py의 API 엔드포인트를 Vercel 서버리스로 제공합니다.

Vercel Python Runtime은 FastAPI를 네이티브로 지원합니다.
`app` 변수를 export하면 자동으로 ASGI 앱으로 인식됩니다.
"""

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import os
from datetime import datetime

from .database import connect_to_mongo, close_mongo_connection, get_database, get_collection
from .models import SignupRequest, LoginRequest, TokenResponse, UserResponse
from .auth import hash_password, verify_password, create_access_token


@asynccontextmanager
async def lifespan(app: FastAPI):
    """애플리케이션 시작/종료 시 실행"""
    try:
        connect_to_mongo()
    except Exception as e:
        print(f"⚠️ MongoDB 연결 실패 (계속 진행): {e}")
    yield
    close_mongo_connection()


app = FastAPI(lifespan=lifespan)

# CORS 설정 - Vercel에서는 프론트엔드와 같은 도메인이므로 기본적으로 불필요
# 다만 로컬 개발 시 또는 커스텀 도메인 사용 시를 위해 환경변수로 설정 가능
cors_origins_env = os.getenv("CORS_ORIGINS", "")
if cors_origins_env:
    cors_origins = [origin.strip() for origin in cors_origins_env.split(",") if origin.strip()]
    if cors_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=cors_origins,
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )


# ==================== API 엔드포인트 ====================

@app.get("/api/")
def api_index():
    return {"details": "Hello, World!"}


@app.get("/api/health")
def health_check():
    """서버 및 데이터베이스 상태 확인"""
    try:
        db = get_database()
        db.admin.command('ping')
        return {
            "status": "ok",
            "message": "Server is running",
            "database": "connected",
            "runtime": "vercel-serverless"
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
        from bson import ObjectId

        collection = get_collection(collection_name)
        documents = list(collection.find().limit(limit))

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
        collection = get_collection("social_links")
        links = list(collection.find().sort("order", 1))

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
            "data": []
        }


@app.get("/api/contact/email")
def get_contact_email():
    """연락처 이메일 조회"""
    try:
        collection = get_collection("contact_info")
        contact = collection.find_one(sort=[("updated_at", -1)])

        if contact:
            return {
                "status": "ok",
                "email": contact.get("email", "")
            }
        else:
            return {
                "status": "ok",
                "email": ""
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
        collection = get_collection("projects")
        projects = list(collection.find().sort([("order", 1), ("created_at", -1)]))

        result = []
        for project in projects:
            result.append({
                "name": project.get("name", ""),
                "imageKey": project.get("imageKey", ""),
                "descriptionKey": project.get("descriptionKey", ""),
                "date": project.get("date", ""),
                "status": project.get("status", "offline"),
            })

        return {
            "status": "ok",
            "data": result
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e),
            "data": []
        }


@app.get("/api/writings")
def get_writings():
    """Writings 목록 조회"""
    try:
        collection = get_collection("writings")
        writings = list(collection.find().sort([("order", 1), ("created_at", -1)]))

        result = []
        for writing in writings:
            result.append({
                "name": writing.get("name", ""),
                "descriptionKey": writing.get("descriptionKey", ""),
                "status": writing.get("status", "offline"),
            })

        return {
            "status": "ok",
            "data": result
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e),
            "data": []
        }


@app.get("/api/works")
def get_works():
    """Works 목록 조회"""
    try:
        collection = get_collection("works")
        works = list(collection.find().sort([("order", 1), ("created_at", -1)]))

        result = []
        for work in works:
            result.append({
                "name": work.get("name", ""),
                "imageKey": work.get("imageKey", ""),
                "descriptionKey": work.get("descriptionKey", ""),
                "date": work.get("date", ""),
                "status": work.get("status", "offline"),
            })

        return {
            "status": "ok",
            "data": result
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e),
            "data": []
        }


@app.post("/api/auth/signup", response_model=TokenResponse)
def signup(request: SignupRequest):
    """회원가입"""
    try:
        users_collection = get_collection("users")

        existing_user_by_id = users_collection.find_one({"id": request.id})
        if existing_user_by_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="이미 사용 중인 ID입니다."
            )

        existing_user_by_email = users_collection.find_one({"email": request.email})
        if existing_user_by_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="이미 사용 중인 이메일입니다."
            )

        hashed_password = hash_password(request.password)

        user_data = {
            "id": request.id,
            "email": request.email,
            "password": hashed_password,
            "created_at": datetime.utcnow().isoformat() + "Z",
            "updated_at": datetime.utcnow().isoformat() + "Z"
        }

        result = users_collection.insert_one(user_data)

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

        if not verify_password(request.password, user["password"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="이메일/아이디 또는 비밀번호가 올바르지 않습니다."
            )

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
