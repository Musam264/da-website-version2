"""
MongoDB 연결 모듈 (Vercel Serverless 최적화)

서버리스 환경에서는 함수 인스턴스가 재사용될 수 있으므로,
모듈 레벨에서 커넥션을 캐싱하여 Cold Start 비용을 줄입니다.
"""

from pymongo import MongoClient
from pymongo.database import Database
from pymongo.errors import ConnectionFailure
import os

# 환경 변수에서 설정 읽기 (Vercel 대시보드에서 설정)
MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "da_website")

# 전역 MongoDB 클라이언트 및 데이터베이스 인스턴스
# 서버리스에서 함수 인스턴스 재사용 시 커넥션 재사용
_client: MongoClient = None
_database: Database = None


def connect_to_mongo():
    """MongoDB에 연결"""
    global _client, _database

    try:
        _client = MongoClient(
            MONGODB_URI,
            serverSelectionTimeoutMS=5000,
            # 서버리스 환경 최적화
            maxPoolSize=10,
            minPoolSize=0,
            maxIdleTimeMS=45000,
            connectTimeoutMS=5000,
            socketTimeoutMS=10000,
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
