import React, { useMemo, useState, useEffect } from "react";
import Navigator from "../components/navigator/navigator";
import BottomLogo from "../components/navigator/BottomLogo";
import { daStar, daStarWhite } from "../assets/images";
import { useTheme } from "../contexts/ThemeContext";
import { useLanguage } from "../contexts/LanguageContext";
import { useFont } from "../contexts/FontContext";
import { usePageLoadSound } from "../contexts/SoundContext";
import { get } from "../utils/api";

// Fallback data (MongoDB 연결 실패 시 사용)
const FALLBACK_SOCIAL_LINKS = [
  {
    href: "https://www.linkedin.com",
    label: "LinkedIn",
  },
  {
    href: "https://github.com",
    label: "GitHub",
  },
  {
    href: "https://www.instagram.com/da_daseong?igsh=ZnJteHFncGEzemZu&utm_source=qr",
    label: "Instagram",
  },
];

const FALLBACK_EMAIL = "da@daseong.com";

function Contact() {
  const { theme } = useTheme();
  const { language, t } = useLanguage();
  const { font } = useFont();

  // MongoDB에서 가져온 데이터 상태
  const [socialLinks, setSocialLinks] = useState(FALLBACK_SOCIAL_LINKS);
  const [email, setEmail] = useState(FALLBACK_EMAIL);
  const [loading, setLoading] = useState(true);

  // 페이지 로드 시 사운드 재생 (공통 훅 사용)
  usePageLoadSound(20);

  // MongoDB에서 데이터 가져오기
  useEffect(() => {
    const fetchContactData = async () => {
      try {
        setLoading(true);
        
        // 소셜 링크와 이메일을 병렬로 가져오기
        const [socialResponse, emailResponse] = await Promise.all([
          get("/contact/social-links").catch(() => ({ status: "error", data: [] })),
          get("/contact/email").catch(() => ({ status: "error", email: "" }))
        ]);

        // 소셜 링크 설정
        if (socialResponse.status === "ok" && socialResponse.data && socialResponse.data.length > 0) {
          setSocialLinks(socialResponse.data);
        } else {
          // 데이터가 없거나 에러 시 fallback 사용
          setSocialLinks(FALLBACK_SOCIAL_LINKS);
        }

        // 이메일 설정
        if (emailResponse.status === "ok" && emailResponse.email) {
          setEmail(emailResponse.email);
        } else {
          // 데이터가 없거나 에러 시 fallback 사용
          setEmail(FALLBACK_EMAIL);
        }
      } catch (error) {
        console.warn("연락처 데이터 로드 실패, 기본값 사용:", error);
        // 에러 시 fallback 데이터 사용
        setSocialLinks(FALLBACK_SOCIAL_LINKS);
        setEmail(FALLBACK_EMAIL);
      } finally {
        setLoading(false);
      }
    };

    fetchContactData();
  }, []);

  // Memoized values
  const starIconSrc = useMemo(
    () => (theme === "black" ? daStarWhite : daStar),
    [theme]
  );

  const imageKey = useMemo(
    () => `${theme}-${language}-${font}`,
    [theme, language, font]
  );

  const translations = useMemo(
    () => ({
      title: t("contact.title"),
      description: t("contact.description"),
      email: t("contact.email"),
      social: t("contact.social"),
    }),
    [t]
  );

  return (
    <div className="contact-page">
      <Navigator />
      <main className="contact-section">
        <div className="contact-title-group">
          <img
            key={`${imageKey}-contact-title`}
            className="contact-title-icon"
            src={starIconSrc}
            alt=""
          />
          <h1 className="contact-title">
            {String(translations.title).replace(/\s+/g, "").toUpperCase()}
          </h1>
          <div className="contact-title-divider"></div>
        </div>
        <div className="contact-content">
          <p className="contact-description">{translations.description}</p>
          <div className="contact-methods">
            <div className="contact-method">
              <div className="contact-method-title-group">
                <img
                  key={`${imageKey}-email`}
                  className="contact-method-title-icon"
                  src={starIconSrc}
                  alt=""
                />
                <h2 className="contact-method-title">{translations.email}</h2>
                <div className="contact-method-title-divider"></div>
              </div>
              <a href={`mailto:${email}`} className="contact-link">
                {email}
              </a>
            </div>
            <div className="contact-method">
              <div className="contact-method-title-group">
                <img
                  key={`${imageKey}-social`}
                  className="contact-method-title-icon"
                  src={starIconSrc}
                  alt=""
                />
                <h2 className="contact-method-title">{translations.social}</h2>
                <div className="contact-method-title-divider"></div>
              </div>
              <ul className="contact-links">
                {socialLinks.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="contact-link"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </main>
      <BottomLogo />
    </div>
  );
}

export default Contact;

