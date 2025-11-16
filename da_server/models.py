"""Pydantic 모델 정의"""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional


class SignupRequest(BaseModel):
    """회원가입 요청 모델"""
    id: str = Field(..., min_length=1, description="사용자 ID")
    email: EmailStr = Field(..., description="이메일 주소")
    password: str = Field(..., min_length=6, description="비밀번호 (최소 6자)")


class LoginRequest(BaseModel):
    """로그인 요청 모델"""
    email_or_id: str = Field(..., description="이메일 또는 ID")
    password: str = Field(..., description="비밀번호")


class TokenResponse(BaseModel):
    """토큰 응답 모델"""
    access_token: str
    token_type: str = "bearer"
    user_id: str
    email: str


class UserResponse(BaseModel):
    """사용자 정보 응답 모델"""
    id: str
    email: str
    created_at: str

