import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navigator from "../components/navigator/navigator";
import BottomLogo from "../components/navigator/BottomLogo";
import { daStar, daStarWhite } from "../assets/images";
import { useTheme } from "../contexts/ThemeContext";
import { useFont } from "../contexts/FontContext";
import { usePageLoadSound, useSound } from "../contexts/SoundContext";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { useMemo } from "react";
import config from "../config";

function MyPage() {
  const { theme } = useTheme();
  const { font } = useFont();
  const { t } = useLanguage();
  const { playClickSound } = useSound();
  const { isAuthenticated, user, logout, loading } = useAuth();
  const navigate = useNavigate();

  // 페이지 로드 시 사운드 재생
  usePageLoadSound(20);

  // 로그인 기능이 비활성화된 경우 홈으로 리다이렉트
  useEffect(() => {
    if (!config.ENABLE_AUTH) {
      navigate("/da", { replace: true });
    }
  }, [navigate]);

  // 인증되지 않은 경우 로그인 페이지로 리다이렉트
  useEffect(() => {
    if (config.ENABLE_AUTH && !loading && !isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, loading, navigate]);

  // Memoized values
  const starIconSrc = useMemo(
    () => (theme === "black" ? daStarWhite : daStar),
    [theme]
  );

  const imageKey = useMemo(() => `${theme}-${font}`, [theme, font]);

  const handleLogout = () => {
    logout();
    navigate("/da");
  };

  // 로딩 중이거나 인증되지 않은 경우
  if (loading || !isAuthenticated) {
    return null;
  }

  return (
    <div className="login-page">
      <Navigator />
      <main className="login-section">
        <div className="login-title-group">
          <img
            key={`${imageKey}-mypage-title`}
            className="login-title-icon"
            src={starIconSrc}
            alt="Star icon"
          />
          <h1 className="login-title">MYPAGE</h1>
          <div className="login-title-divider"></div>
        </div>
        <p className="login-description">{t("mypage.description")}</p>

        <div className="login-form">
          <div className="login-field">
            <label className="login-label">{t("mypage.userId")}</label>
            <div className="mypage-info-value">{user?.id || ""}</div>
          </div>

          <div className="login-field">
            <label className="login-label">{t("mypage.email")}</label>
            <div className="mypage-info-value">{user?.email || ""}</div>
          </div>

          <button
            type="button"
            className="login-submit"
            onClick={handleLogout}
            state={{ suppressLinkSound: true }}
          >
            {t("mypage.logout")}
          </button>
        </div>
      </main>
      <BottomLogo />
    </div>
  );
}

export default MyPage;
