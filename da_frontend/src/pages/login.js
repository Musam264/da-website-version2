import React, { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import Navigator from "../components/navigator/navigator";
import BottomLogo from "../components/navigator/BottomLogo";
import { daStar, daStarWhite } from "../assets/images";
import { useTheme } from "../contexts/ThemeContext";
import { useLanguage } from "../contexts/LanguageContext";
import { useFont } from "../contexts/FontContext";
import { usePageLoadSound, useSound } from "../contexts/SoundContext";
import { post, setToken } from "../utils/api";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import config from "../config";

function Login() {
  const { theme } = useTheme();
  const { font } = useFont();
  const { t, language } = useLanguage();
  const { playClickNegativeSound } = useSound();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [emailOrId, setEmailOrId] = useState("");
  const [password, setPassword] = useState("");
  const [errorKey, setErrorKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [showErrorOverlay, setShowErrorOverlay] = useState(false);

  // 페이지 로드 시 사운드 재생
  usePageLoadSound(20);

  // 로그인 기능이 비활성화된 경우 홈으로 리다이렉트
  useEffect(() => {
    if (!config.ENABLE_AUTH) {
      navigate("/da", { replace: true });
    }
  }, [navigate]);

  // Memoized values
  const starIconSrc = useMemo(
    () => (theme === "black" ? daStarWhite : daStar),
    [theme]
  );

  const imageKey = useMemo(() => `${theme}-${font}`, [theme, font]);

  const handleInvalid = (e) => {
    e.preventDefault();
    playClickNegativeSound();
    setErrorKey("login.invalidCredentials");
    setShowErrorOverlay(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorKey("");

    // 빈 값 체크 (아이디/이메일 또는 비밀번호가 비어있으면 오류 사운드 재생)
    const trimmedId = emailOrId.trim();
    const trimmedPassword = password.trim();

    if (!trimmedId || !trimmedPassword) {
      playClickNegativeSound();
      setErrorKey("login.invalidCredentials");
      setShowErrorOverlay(true);
      return;
    }

    setLoading(true);

    try {
      const response = await post("/auth/login", {
        email_or_id: trimmedId,
        password,
      });

      // 로그인 성공 처리
      if (response.access_token) {
        // 토큰 저장
        setToken(response.access_token);
        // AuthContext 업데이트
        login(response.access_token, {
          id: response.user_id,
          email: response.email,
        });
        // 홈 페이지로 리다이렉트
        navigate("/da");
      }
    } catch (err) {
      playClickNegativeSound();
      // 서버에서 오는 메시지는 번역 키가 아니므로 기본 메시지 사용
      setErrorKey("login.invalidCredentials");
      setShowErrorOverlay(true);
    } finally {
      setLoading(false);
    }
  };

  // 오류 오버레이 자동 제거
  useEffect(() => {
    if (showErrorOverlay) {
      const timer = setTimeout(() => {
        setShowErrorOverlay(false);
      }, 1000); // 애니메이션 시간과 맞춤
      return () => clearTimeout(timer);
    }
  }, [showErrorOverlay]);

  // 에러 메시지 번역 (언어 변경 시 자동 업데이트)
  const errorMessage = useMemo(() => {
    return errorKey ? t(errorKey) : "";
  }, [errorKey, t]);

  return (
    <div className="login-page">
      {showErrorOverlay && <div className="error-overlay"></div>}
      <Navigator />
      <main className="login-section">
        <div className="login-title-group">
          <img
            key={`${imageKey}-login-title`}
            className="login-title-icon"
            src={starIconSrc}
            alt=""
          />
          <h1 className="login-title">LOGIN</h1>
          <div className="login-title-divider"></div>
        </div>
        <div className="login-content">
          <p className="login-description">{t("login.description")}</p>
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="email-or-id" className="login-label">
                {t("login.emailOrId")}
              </label>
              <input
                id="email-or-id"
                type="text"
                className="login-input"
                value={emailOrId}
                onChange={(e) => setEmailOrId(e.target.value)}
                onInvalid={handleInvalid}
                required
                autoComplete="username"
                placeholder={t("login.emailOrIdPlaceholder")}
              />
            </div>
            <div className="login-field">
              <label htmlFor="password" className="login-label">
                {t("login.password")}
              </label>
              <input
                id="password"
                type="password"
                className="login-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onInvalid={handleInvalid}
                required
                autoComplete="current-password"
                placeholder={t("login.passwordPlaceholder")}
              />
            </div>
            {errorMessage && (
              <div className="login-error">
                <div className="login-error-indicator"></div>
                <span>{errorMessage}</span>
              </div>
            )}
            <button type="submit" className="login-submit" disabled={loading}>
              {loading ? t("login.loading") : t("login.submit")}
            </button>
          </form>
          <div className="login-signup-link">
            <span>{t("login.signupPrompt")} </span>
            <Link to="/signup" className="login-signup-button">
              {t("login.signupAction")}
            </Link>
          </div>
        </div>
      </main>
      <BottomLogo />
    </div>
  );
}

export default Login;
