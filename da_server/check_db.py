#!/usr/bin/env python3
"""MongoDB 연결 및 데이터 확인 스크립트"""

from database import connect_to_mongo, get_database, get_collection
import json

def check_connection():
    """MongoDB 연결 상태 확인"""
    try:
        db = get_database()
        # 연결 테스트
        db.admin.command('ping')
        print("✅ MongoDB 연결 성공!")
        return True
    except Exception as e:
        print(f"❌ MongoDB 연결 실패: {e}")
        return False

def list_collections():
    """모든 컬렉션 목록 확인"""
    try:
        db = get_database()
        collections = db.list_collection_names()
        print(f"\n📁 컬렉션 목록 ({len(collections)}개):")
        for col in collections:
            count = db[col].count_documents({})
            print(f"  - {col}: {count}개 문서")
        return collections
    except Exception as e:
        print(f"❌ 컬렉션 목록 조회 실패: {e}")
        return []

def show_collection_data(collection_name, limit=5):
    """컬렉션의 데이터 확인"""
    try:
        collection = get_collection(collection_name)
        documents = list(collection.find().limit(limit))
        print(f"\n📄 '{collection_name}' 컬렉션 데이터 (최대 {limit}개):")
        if not documents:
            print("  (데이터 없음)")
        else:
            for i, doc in enumerate(documents, 1):
                # _id를 문자열로 변환 (JSON 직렬화를 위해)
                doc_str = json.dumps(doc, default=str, ensure_ascii=False, indent=2)
                print(f"\n  [{i}]")
                print(f"  {doc_str}")
    except Exception as e:
        print(f"❌ 데이터 조회 실패: {e}")

def insert_sample_data():
    """샘플 데이터 추가 (테스트용)"""
    try:
        # 소셜 링크 데이터
        social_collection = get_collection("social_links")
        sample_social = [
            {
                "href": "https://www.linkedin.com",
                "label": "LinkedIn",
                "order": 1
            },
            {
                "href": "https://github.com",
                "label": "GitHub",
                "order": 2
            },
            {
                "href": "https://www.instagram.com/da_daseong?igsh=ZnJteHFncGEzemZu&utm_source=qr",
                "label": "Instagram",
                "order": 3
            }
        ]
        
        # 기존 데이터 삭제 후 추가
        social_collection.delete_many({})
        social_collection.insert_many(sample_social)
        print("✅ 소셜 링크 샘플 데이터 추가 완료")
        
        # 이메일 데이터
        contact_collection = get_collection("contact_info")
        sample_contact = {
            "email": "da@daseong.com",
            "updated_at": "2024-01-01T00:00:00Z"
        }
        
        contact_collection.delete_many({})
        contact_collection.insert_one(sample_contact)
        print("✅ 연락처 정보 샘플 데이터 추가 완료")
        
    except Exception as e:
        print(f"❌ 샘플 데이터 추가 실패: {e}")

if __name__ == "__main__":
    print("=" * 50)
    print("MongoDB 연결 및 데이터 확인")
    print("=" * 50)
    
    # 연결 확인
    if not check_connection():
        print("\n⚠️ MongoDB 서버가 실행 중인지 확인하세요.")
        print("   로컬 MongoDB: mongod")
        print("   또는 .env 파일에 MONGODB_URI를 설정하세요.")
        exit(1)
    
    # 컬렉션 목록
    collections = list_collections()
    
    # 각 컬렉션 데이터 확인
    if collections:
        for col in collections:
            show_collection_data(col)
    else:
        print("\n💡 샘플 데이터를 추가하시겠습니까? (y/n): ", end="")
        choice = input().strip().lower()
        if choice == 'y':
            insert_sample_data()
            print("\n새로 추가된 데이터:")
            list_collections()
            show_collection_data("social_links")
            show_collection_data("contact_info")

