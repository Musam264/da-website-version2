import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { getToken, removeToken } from "../utils/api";
import { useNavigate } from "react-router-dom";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // 토큰 확인 및 사용자 정보 로드
  useEffect(() => {
    const token = getToken();
    if (token) {
      // 토큰이 있으면 인증된 것으로 간주
      // 실제로는 토큰을 검증하고 사용자 정보를 가져와야 함
      setIsAuthenticated(true);
      // 토큰에서 사용자 정보 추출 (간단한 방법)
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setUser({
          id: payload.sub,
          email: payload.email
        });
      } catch (e) {
        // 토큰 파싱 실패 시 로그아웃
        removeToken();
        setIsAuthenticated(false);
      }
    } else {
      setIsAuthenticated(false);
      setUser(null);
    }
    setLoading(false);
  }, []);

  const login = useCallback((token, userData) => {
    setIsAuthenticated(true);
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    removeToken();
    setIsAuthenticated(false);
    setUser(null);
  }, []);

  const contextValue = useMemo(
    () => ({
      isAuthenticated,
      user,
      loading,
      login,
      logout,
    }),
    [isAuthenticated, user, loading, login, logout]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

