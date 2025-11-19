import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  logoWordmark,
  logoWordmarkWhite,
  mobileLogoBlack,
  mobileLogoWhite,
  daStar,
  daStarWhite,
} from "../../assets/images";
import { useTheme } from "../../contexts/ThemeContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { useFont } from "../../contexts/FontContext";
import { useSound } from "../../contexts/SoundContext";
import { useAuth } from "../../contexts/AuthContext";
import config from "../../config";

// Hoisted static data to avoid re-creation on every render
const BASE_NAV_LINKS = [
  { href: "/da", labelKey: "nav.about" },
  { href: "/writings", labelKey: "nav.writings" },
  { href: "/works", labelKey: "nav.works" },
  { href: "/contact", labelKey: "nav.contact" },
];

const LANGUAGES = [
  { code: "en", label: "EN" },
  { code: "ko", label: "KO" },
  { code: "ja", label: "JA" },
  { code: "es", label: "ES" },
  { code: "fr", label: "FR" },
];

const FONTS = [
  { code: "inter", label: "Modern" },
  { code: "galmuri", label: "Pixel" },
];

function Navigator() {
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage, t } = useLanguage();
  const { font, toggleFont, isTransitioning } = useFont();
  const { 
    playFontSwitchSound,
    playColorSwitchSound,
    playLanguageSound
  } = useSound();
  const { isAuthenticated } = useAuth();
  const [showLinks, setShowLinks] = useState(true);

  // 로그인 상태에 따라 네비게이션 링크 생성
  const navLinks = useMemo(() => {
    const links = [...BASE_NAV_LINKS];
    // 로그인 기능이 활성화된 경우에만 Login/MYPAGE 링크 추가
    if (config.ENABLE_AUTH) {
      if (isAuthenticated) {
        links.push({ href: "/mypage", labelKey: "nav.mypage" });
      } else {
        links.push({ href: "/login", labelKey: "nav.login" });
      }
    }
    return links;
  }, [isAuthenticated]);

  // refs to avoid effect re-runs and stale closures
  const wasScrolledDownRef = useRef(false);
  const autoHideTimerRef = useRef(null);

  const clearAutoHide = useCallback(() => {
    if (autoHideTimerRef.current) {
      clearTimeout(autoHideTimerRef.current);
      autoHideTimerRef.current = null;
    }
  }, []);

  const scheduleAutoHide = useCallback(() => {
    clearAutoHide();
    autoHideTimerRef.current = setTimeout(() => {
      if (window.scrollY > 0) {
        setShowLinks(false);
      }
    }, 3000);
  }, [clearAutoHide]);

  useEffect(() => {
    // initial auto-hide schedule
    scheduleAutoHide();

    const handleScroll = () => {
      if (window.scrollY === 0) {
        if (wasScrolledDownRef.current) {
          setShowLinks(true);
          wasScrolledDownRef.current = false;
          scheduleAutoHide();
        }
      } else {
        setShowLinks(false);
        wasScrolledDownRef.current = true;
        clearAutoHide();
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      clearAutoHide();
      window.removeEventListener("scroll", handleScroll);
    };
  }, [scheduleAutoHide, clearAutoHide]);

  // 화면 클릭 시 links 숨기기 (모바일)
  useEffect(() => {
    if (!showLinks) return;

    const handleClickOutside = (e) => {
      const nav = document.querySelector(".site-nav");
      const linksContainer = document.querySelector(
        ".site-nav__da-links-container"
      );
      const logoButton = document.querySelector(
        ".site-nav__mobile-logo-button"
      );

      if (
        nav &&
        linksContainer &&
        logoButton &&
        !linksContainer.contains(e.target) &&
        !logoButton.contains(e.target)
      ) {
        setShowLinks(false);
      }
    };

    const timeoutId = setTimeout(() => {
      document.addEventListener("click", handleClickOutside);
    }, 100);

    return () => {
      clearTimeout(timeoutId);
      document.removeEventListener("click", handleClickOutside);
    };
  }, [showLinks]);

  const location = useLocation();
  const activePath = useMemo(() => location.pathname, [location.pathname]);

  // 페이지 이동 시 links 닫기 (모바일) - React Router location 변경 감지
  useEffect(() => {
    setShowLinks(false);
  }, [location.pathname]);

  const handleMobileLogoClick = useCallback((e) => {
    e.preventDefault();
    // 모바일에서는 소리 재생하지 않음
    setShowLinks((prev) => !prev);
  }, []);

  // 리퀴드 글래스 효과 활성화 여부 (true: 리퀴드 글래스, false: 기존 반투명 효과)
  const useLiquidGlass = true;

  // 리퀴드 글래스 스타일 객체 (npm 패키지 사용 시)
  const liquidGlassStyle = useLiquidGlass ? {
    background: theme === "black" 
      ? "rgba(0, 0, 0, 0.25)" 
      : "rgba(255, 255, 255, 0.25)",
    backdropFilter: "blur(20px) saturate(180%)",
    WebkitBackdropFilter: "blur(20px) saturate(180%)",
    borderBottom: `1px solid ${theme === "black" 
      ? "rgba(255, 255, 255, 0.18)" 
      : "rgba(255, 255, 255, 0.18)"}`,
    boxShadow: theme === "black"
      ? "0 8px 32px 0 rgba(0, 0, 0, 0.3)"
      : "0 8px 32px 0 rgba(0, 0, 0, 0.05)",
  } : {};

  return (
    <header
      className={`site-nav ${!showLinks ? "site-nav--links-hidden" : ""} ${
        useLiquidGlass ? "site-nav--liquid-glass" : ""
      }`}
      style={useLiquidGlass ? liquidGlassStyle : {}}
    >
      <div className="site-nav__inner">
        <div className="site-nav__brand-group">
          <img
            className="site-nav__wordmark"
            src={theme === "black" ? logoWordmarkWhite : logoWordmark}
            alt=""
            aria-hidden="true"
          />
          <div className="site-nav__mobile-header">
            <button
              className="site-nav__mobile-logo-button"
              onClick={handleMobileLogoClick}
              aria-label="Toggle navigation"
            >
              <img
                className="site-nav__mobile-logo"
                src={theme === "black" ? mobileLogoWhite : mobileLogoBlack}
                alt="DaName"
              />
            </button>
            <div
              className={`site-nav__palette site-nav__palette--mobile ${
                showLinks ? "site-nav__palette--hidden" : ""
              }`}
            >
              <button
                className="site-nav__palette-item"
                onClick={(e) => {
                  e.preventDefault();
                  if (theme !== "white") {
                    playColorSwitchSound("white");
                  }
                  toggleTheme("white");
                }}
                aria-label="Switch to white theme"
              >
                {theme === "white" && (
                  <img
                    key={`${theme}-${language}-mobile`}
                    className="site-nav__theme-star"
                    src={theme === "black" ? daStarWhite : daStar}
                    alt=""
                    aria-hidden="true"
                  />
                )}
                <span className="site-nav__label">White</span>
              </button>
              <button
                className="site-nav__palette-item"
                onClick={(e) => {
                  e.preventDefault();
                  if (theme !== "black") {
                    playColorSwitchSound("black");
                  }
                  toggleTheme("black");
                }}
                aria-label="Switch to black theme"
              >
                {theme === "black" && (
                  <img
                    key={`${theme}-${language}-mobile`}
                    className="site-nav__theme-star"
                    src={theme === "black" ? daStarWhite : daStar}
                    alt=""
                    aria-hidden="true"
                  />
                )}
                <span className="site-nav__label">Black</span>
              </button>
              <span className="site-nav__separator">/</span>
              <ul className="site-nav__language-list">
                {LANGUAGES.map((lang) => (
                  <li key={lang.code}>
                    <button
                      className="site-nav__palette-item site-nav__language-item"
                      onClick={(e) => {
                        e.preventDefault();
                        if (language !== lang.code) {
                          playLanguageSound(lang.code);
                        }
                        toggleLanguage(lang.code);
                      }}
                      aria-label={`Switch to ${lang.label}`}
                    >
                      {language === lang.code && (
                        <img
                          className="site-nav__language-star"
                          src={theme === "black" ? daStarWhite : daStar}
                          alt=""
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`site-nav__label ${
                          language === lang.code
                            ? "site-nav__label--active"
                            : ""
                        }`}
                      >
                        {lang.label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="site-nav__overlay">
            <div className="site-nav__right-group">
              <nav
                aria-label="Primary navigation"
                className={`site-nav__da-links-container ${
                  showLinks ? "site-nav__da-links-container--visible" : ""
                }`}
              >
                <ul className="site-nav__da-links">
                  {navLinks.map((link) => {
                    const isActive = activePath === link.href;
                    return (
                      <li key={link.href}>
                        <Link
                          className={`site-nav__da-link ${
                            isActive ? "site-nav__da-link--active" : ""
                          }`}
                          to={link.href}
                        >
                          {isActive && (
                            <img
                              key={`${theme}-${language}-${link.href}`}
                              className="site-nav__da-link-star"
                              src={theme === "black" ? daStarWhite : daStar}
                              alt=""
                              aria-hidden="true"
                            />
                          )}
                          {t(link.labelKey)}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
              <div className="site-nav__font-list--mobile">
                <ul className="site-nav__font-list">
                  {FONTS.map((fontItem) => (
                    <li key={fontItem.code}>
                      <button
                        className="site-nav__palette-item site-nav__font-item"
                        disabled={isTransitioning}
                        onClick={(e) => {
                          e.preventDefault();
                          if (!isTransitioning && font !== fontItem.code) {
                            playFontSwitchSound(fontItem.code);
                            toggleFont(fontItem.code);
                          }
                        }}
                        aria-label={`Switch to ${fontItem.label} font`}
                      >
                        {font === fontItem.code && (
                          <img
                            key={`${theme}-${language}-${font}-${fontItem.code}-mobile`}
                            className="site-nav__font-star"
                            src={theme === "black" ? daStarWhite : daStar}
                            alt=""
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`site-nav__label ${
                            font === fontItem.code
                              ? "site-nav__label--active"
                              : ""
                          }`}
                        >
                          {fontItem.label}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="site-nav__palette site-nav__palette--desktop">
                <button
                  className="site-nav__palette-item"
                  onClick={(e) => {
                    e.preventDefault();
                    if (theme !== "white") {
                      playColorSwitchSound("white");
                    }
                    toggleTheme("white");
                  }}
                  aria-label="Switch to white theme"
                >
                  {theme === "white" && (
                    <img
                      key={`${theme}-${language}`}
                      className="site-nav__theme-star"
                      src={theme === "black" ? daStarWhite : daStar}
                      alt=""
                      aria-hidden="true"
                    />
                  )}
                  <span className="site-nav__label">White</span>
                </button>
                <button
                  className="site-nav__palette-item"
                  onClick={(e) => {
                    e.preventDefault();
                    if (theme !== "black") {
                      playColorSwitchSound("black");
                    }
                    toggleTheme("black");
                  }}
                  aria-label="Switch to black theme"
                >
                  {theme === "black" && (
                    <img
                      key={`${theme}-${language}`}
                      className="site-nav__theme-star"
                      src={theme === "black" ? daStarWhite : daStar}
                      alt=""
                      aria-hidden="true"
                    />
                  )}
                  <span className="site-nav__label">Black</span>
                </button>
                <span className="site-nav__separator">/</span>
                <ul className="site-nav__language-list">
                  {LANGUAGES.map((lang) => (
                    <li key={lang.code}>
                      <button
                        className="site-nav__palette-item site-nav__language-item"
                        onClick={(e) => {
                          e.preventDefault();
                          if (language !== lang.code) {
                            playLanguageSound(lang.code);
                          }
                          toggleLanguage(lang.code);
                        }}
                        aria-label={`Switch to ${lang.label}`}
                      >
                        {language === lang.code && (
                          <img
                            key={`${theme}-${language}-${lang.code}`}
                            className="site-nav__language-star"
                            src={theme === "black" ? daStarWhite : daStar}
                            alt=""
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`site-nav__label ${
                            language === lang.code
                              ? "site-nav__label--active"
                              : ""
                          }`}
                        >
                          {lang.label}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                <span className="site-nav__separator">/</span>
                <ul className="site-nav__font-list">
                  {FONTS.map((fontItem) => (
                    <li key={fontItem.code}>
                      <button
                        className="site-nav__palette-item site-nav__font-item"
                        disabled={isTransitioning}
                        onClick={(e) => {
                          e.preventDefault();
                          if (!isTransitioning && font !== fontItem.code) {
                            playFontSwitchSound(fontItem.code);
                            toggleFont(fontItem.code);
                          }
                        }}
                        aria-label={`Switch to ${fontItem.label} font`}
                      >
                        {font === fontItem.code && (
                          <img
                            key={`${theme}-${language}-${font}-${fontItem.code}`}
                            className="site-nav__font-star"
                            src={theme === "black" ? daStarWhite : daStar}
                            alt=""
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`site-nav__label ${
                            font === fontItem.code
                              ? "site-nav__label--active"
                              : ""
                          }`}
                        >
                          {fontItem.label}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navigator;
