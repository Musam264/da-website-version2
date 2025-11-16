import React, { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import Navigator from "../components/navigator/navigator";
import BottomLogo from "../components/navigator/BottomLogo";
import { daStar, daStarWhite } from "../assets/images";
import { useTheme } from "../contexts/ThemeContext";
import { useFont } from "../contexts/FontContext";
import { usePageLoadSound, useSound } from "../contexts/SoundContext";
import { post, setToken } from "../utils/api";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../contexts/LanguageContext";
import { useAuth } from "../contexts/AuthContext";
import config from "../config";

function Signup() {
  const { theme } = useTheme();
  const { font } = useFont();
  const { t } = useLanguage();
  const { playClickSound, playClickNegativeSound } = useSound();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [id, setId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [idError, setIdError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [genericError, setGenericError] = useState("");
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
    setShowErrorOverlay(true);
    // 필드별로 다른 에러 메시지 표시
    const fieldId = e.target.id;
    const fieldValue = e.target.value.trim();

    if (fieldId === "signup-id") {
      setIdError("signup.emptyId");
    } else if (fieldId === "signup-email") {
      // 빈 값인지 형식 오류인지 구분
      if (!fieldValue) {
        setEmailError("signup.emptyEmail");
      } else {
        setEmailError("signup.invalidEmail");
      }
    } else if (fieldId === "signup-password") {
      setPasswordError("signup.emptyPassword");
    } else if (fieldId === "signup-confirm-password") {
      setConfirmPasswordError("signup.emptyConfirmPassword");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // 모든 오류 초기화
    setIdError("");
    setEmailError("");
    setPasswordError("");
    setConfirmPasswordError("");
    setGenericError("");

    // 빈 값 체크
    const trimmedId = id.trim();
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();
    const trimmedConfirmPassword = confirmPassword.trim();

    let hasError = false;

    // ID 검증
    if (!trimmedId) {
      playClickNegativeSound();
      setIdError("signup.emptyId");
      hasError = true;
    }

    // 이메일 검증
    if (!trimmedEmail) {
      playClickNegativeSound();
      setEmailError("signup.emptyEmail");
      hasError = true;
    } else {
      // 이메일 형식 검증
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        playClickNegativeSound();
        setEmailError("signup.invalidEmail");
        hasError = true;
      }
    }

    // 비밀번호 검증
    if (!trimmedPassword) {
      playClickNegativeSound();
      setPasswordError("signup.emptyPassword");
      hasError = true;
    } else if (trimmedPassword.length < 6) {
      playClickNegativeSound();
      setPasswordError("signup.passwordLength");
      hasError = true;
    }

    // 비밀번호 확인 검증
    if (!trimmedConfirmPassword) {
      playClickNegativeSound();
      setConfirmPasswordError("signup.emptyConfirmPassword");
      hasError = true;
    } else if (trimmedPassword && trimmedPassword !== trimmedConfirmPassword) {
      playClickNegativeSound();
      setConfirmPasswordError("signup.passwordMismatch");
      hasError = true;
    }

    // 오류가 있으면 제출 중단
    if (hasError) {
      setShowErrorOverlay(true);
      return;
    }

    setLoading(true);

    try {
      const response = await post("/auth/signup", {
        id: trimmedId,
        email: trimmedEmail,
        password: trimmedPassword,
      });

      // 회원가입 성공 처리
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
      console.error("Signup error:", err); // 디버깅용 로그

      // 서버 오류 처리
      if (err.status === 400) {
        // 중복 ID 또는 이메일 오류
        const errorMessage = err.message || "";
        if (errorMessage.includes("ID") || errorMessage.includes("id")) {
          setIdError("signup.duplicateId");
        } else if (
          errorMessage.includes("이메일") ||
          errorMessage.includes("email") ||
          errorMessage.includes("Email")
        ) {
          setEmailError("signup.duplicateEmail");
        } else {
          setGenericError("signup.genericError");
        }
      } else {
        // 기타 서버 오류 - 실제 오류 메시지 표시
        const errorMessage = err.message || "알 수 없는 오류가 발생했습니다.";
        console.error("Signup failed:", errorMessage);
        setGenericError("signup.genericError");
      }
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

  // 각 필드별 에러 메시지 번역 (언어 변경 시 자동 업데이트)
  const idErrorMessage = useMemo(() => {
    return idError ? t(idError) : "";
  }, [idError, t]);

  const emailErrorMessage = useMemo(() => {
    return emailError ? t(emailError) : "";
  }, [emailError, t]);

  const passwordErrorMessage = useMemo(() => {
    return passwordError ? t(passwordError) : "";
  }, [passwordError, t]);

  const confirmPasswordErrorMessage = useMemo(() => {
    return confirmPasswordError ? t(confirmPasswordError) : "";
  }, [confirmPasswordError, t]);

  const genericErrorMessage = useMemo(() => {
    return genericError ? t(genericError) : "";
  }, [genericError, t]);

  return (
    <div className="login-page">
      {showErrorOverlay && <div className="error-overlay"></div>}
      <Navigator />
      <main className="login-section">
        <div className="login-title-group">
          <img
            key={`${imageKey}-signup-title`}
            className="login-title-icon"
            src={starIconSrc}
            alt=""
          />
          <h1 className="login-title">SIGNUP</h1>
          <div className="login-title-divider"></div>
        </div>
        <div className="login-content">
          <p className="login-description">{t("signup.description")}</p>
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="signup-id" className="login-label">
                {t("signup.id")}
              </label>
              <input
                id="signup-id"
                type="text"
                className="login-input"
                value={id}
                onChange={(e) => {
                  setId(e.target.value);
                  if (idError) setIdError("");
                }}
                onInvalid={handleInvalid}
                required
                autoComplete="username"
                placeholder={t("signup.idPlaceholder")}
              />
              {idErrorMessage && (
                <div className="login-field-error">
                  <div className="login-error-indicator"></div>
                  <span>{idErrorMessage}</span>
                </div>
              )}
            </div>
            <div className="login-field">
              <label htmlFor="signup-email" className="login-label">
                {t("signup.email")}
              </label>
              <input
                id="signup-email"
                type="email"
                className="login-input"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError("");
                }}
                onInvalid={handleInvalid}
                required
                autoComplete="email"
                placeholder={t("signup.emailPlaceholder")}
              />
              {emailErrorMessage && (
                <div className="login-field-error">
                  <div className="login-error-indicator"></div>
                  <span>{emailErrorMessage}</span>
                </div>
              )}
            </div>
            <div className="login-field">
              <label htmlFor="signup-password" className="login-label">
                {t("signup.password")}
              </label>
              <input
                id="signup-password"
                type="password"
                className="login-input"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passwordError) setPasswordError("");
                  // 비밀번호 변경 시 확인 비밀번호 오류도 초기화
                  if (
                    confirmPasswordError &&
                    confirmPasswordError === "signup.passwordMismatch"
                  ) {
                    setConfirmPasswordError("");
                  }
                }}
                onInvalid={handleInvalid}
                required
                autoComplete="new-password"
                minLength={6}
                placeholder={t("signup.passwordPlaceholder")}
              />
              {passwordErrorMessage && (
                <div className="login-field-error">
                  <div className="login-error-indicator"></div>
                  <span>{passwordErrorMessage}</span>
                </div>
              )}
            </div>
            <div className="login-field">
              <label htmlFor="signup-confirm-password" className="login-label">
                {t("signup.confirmPassword")}
              </label>
              <input
                id="signup-confirm-password"
                type="password"
                className="login-input"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (confirmPasswordError) setConfirmPasswordError("");
                }}
                onInvalid={handleInvalid}
                required
                autoComplete="new-password"
                minLength={6}
                placeholder={t("signup.confirmPasswordPlaceholder")}
              />
              {confirmPasswordErrorMessage && (
                <div className="login-field-error">
                  <div className="login-error-indicator"></div>
                  <span>{confirmPasswordErrorMessage}</span>
                </div>
              )}
            </div>
            {genericErrorMessage && (
              <div className="login-error">
                <div className="login-error-indicator"></div>
                <span>{genericErrorMessage}</span>
              </div>
            )}
            <button type="submit" className="login-submit" disabled={loading}>
              {loading ? t("signup.loading") : t("signup.submit")}
            </button>
          </form>
          <div className="login-signup-link">
            <span>{t("signup.haveAccountPrompt")} </span>
            <Link to="/login" className="login-signup-button">
              {t("signup.signinAction")}
            </Link>
          </div>
        </div>
      </main>
      <BottomLogo />
    </div>
  );
}

export default Signup;
