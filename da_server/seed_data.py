#!/usr/bin/env python3
"""MongoDB에 초기 데이터를 추가하는 스크립트"""

from database import connect_to_mongo, get_collection
from datetime import datetime

def seed_social_links():
    """소셜 링크 데이터 추가"""
    try:
        collection = get_collection("social_links")
        
        # 기존 데이터 삭제
        collection.delete_many({})
        
        # 새 데이터 추가
        social_links = [
            {
                "href": "https://www.linkedin.com",
                "label": "LinkedIn",
                "order": 1,
                "created_at": datetime.utcnow().isoformat() + "Z",
                "updated_at": datetime.utcnow().isoformat() + "Z"
            },
            {
                "href": "https://github.com",
                "label": "GitHub",
                "order": 2,
                "created_at": datetime.utcnow().isoformat() + "Z",
                "updated_at": datetime.utcnow().isoformat() + "Z"
            },
            {
                "href": "https://www.instagram.com/da_daseong?igsh=ZnJteHFncGEzemZu&utm_source=qr",
                "label": "Instagram",
                "order": 3,
                "created_at": datetime.utcnow().isoformat() + "Z",
                "updated_at": datetime.utcnow().isoformat() + "Z"
            }
        ]
        
        result = collection.insert_many(social_links)
        print(f"✅ 소셜 링크 {len(result.inserted_ids)}개 추가 완료")
        return True
    except Exception as e:
        print(f"❌ 소셜 링크 추가 실패: {e}")
        return False

def seed_contact_info():
    """연락처 정보 데이터 추가"""
    try:
        collection = get_collection("contact_info")
        
        # 기존 데이터 삭제
        collection.delete_many({})
        
        # 새 데이터 추가
        contact_info = {
            "email": "da@daseong.com",
            "created_at": datetime.utcnow().isoformat() + "Z",
            "updated_at": datetime.utcnow().isoformat() + "Z"
        }
        
        result = collection.insert_one(contact_info)
        print(f"✅ 연락처 정보 추가 완료 (ID: {result.inserted_id})")
        return True
    except Exception as e:
        print(f"❌ 연락처 정보 추가 실패: {e}")
        return False

def main():
    """메인 함수"""
    print("=" * 50)
    print("MongoDB 초기 데이터 추가")
    print("=" * 50)
    
    try:
        # MongoDB 연결
        connect_to_mongo()
        print("✅ MongoDB 연결 성공\n")
        
        # 데이터 추가
        success_count = 0
        
        if seed_social_links():
            success_count += 1
        
        if seed_contact_info():
            success_count += 1
        
        print("\n" + "=" * 50)
        if success_count == 2:
            print("✅ 모든 데이터 추가 완료!")
        else:
            print(f"⚠️ {success_count}/2 데이터 추가 완료")
        print("=" * 50)
        
    except Exception as e:
        print(f"\n❌ 오류 발생: {e}")
        print("\n⚠️ MongoDB 서버가 실행 중인지 확인하세요.")
        print("   로컬 MongoDB: mongod")
        print("   또는 .env 파일에 MONGODB_URI를 설정하세요.")
        exit(1)

if __name__ == "__main__":
    main()

