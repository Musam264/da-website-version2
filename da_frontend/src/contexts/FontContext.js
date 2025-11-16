import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from "react";

const FontContext = createContext();

// 폰트 전환 타이밍 상수
const FONT_TRANSITION_TIMING = {
  FONT_CHANGE_DELAY: 500,      // 최대 흐림 상태에서 폰트 변경까지 지연
  ANIMATION_DURATION: 2000,     // 애니메이션 지속 시간
  BUTTON_ENABLE_DELAY: 2500,    // 버튼 비활성화 해제 지연
};

export function FontProvider({ children }) {
  const [font, setFont] = useState(() => {
    const savedFont = localStorage.getItem("font");
    return savedFont || "inter";
  });
  const [isTransitioning, setIsTransitioning] = useState(false);
  const timeoutRefs = useRef([]);

  useEffect(() => {
    document.documentElement.setAttribute("data-font", font);
    localStorage.setItem("font", font);
  }, [font]);

  // cleanup 함수: 모든 타이머 정리
  useEffect(() => {
    return () => {
      timeoutRefs.current.forEach(clearTimeout);
      timeoutRefs.current = [];
    };
  }, []);

  const toggleFont = useCallback((newFont) => {
    if (newFont === font || isTransitioning) return;

    setIsTransitioning(true);
    document.body.classList.add("font-transitioning");
    
    // 기존 타이머 정리
    timeoutRefs.current.forEach(clearTimeout);
    timeoutRefs.current = [];

    // 최대 흐림 상태에서 폰트 변경
    const timer1 = setTimeout(() => {
      setFont(newFont);
    }, FONT_TRANSITION_TIMING.FONT_CHANGE_DELAY);
    timeoutRefs.current.push(timer1);
    
    // 애니메이션 완료 후 클래스 제거
    const timer2 = setTimeout(() => {
      document.body.classList.remove("font-transitioning");
    }, FONT_TRANSITION_TIMING.ANIMATION_DURATION);
    timeoutRefs.current.push(timer2);
    
    // 버튼 비활성화 해제
    const timer3 = setTimeout(() => {
      setIsTransitioning(false);
    }, FONT_TRANSITION_TIMING.BUTTON_ENABLE_DELAY);
    timeoutRefs.current.push(timer3);
  }, [font, isTransitioning]);

  const contextValue = useMemo(
    () => ({ font, toggleFont, isTransitioning }),
    [font, toggleFont, isTransitioning]
  );

  return (
    <FontContext.Provider value={contextValue}>
      {children}
    </FontContext.Provider>
  );
}

export function useFont() {
  const context = useContext(FontContext);
  if (!context) {
    throw new Error("useFont must be used within a FontProvider");
  }
  return context;
}

