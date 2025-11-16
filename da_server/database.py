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

