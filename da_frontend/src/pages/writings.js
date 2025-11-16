import React, { useMemo, useState, useEffect } from "react";
import Navigator from "../components/navigator/navigator";
import Section from "../components/object/Section";
import Object from "../components/object/Object";
import BottomLogo from "../components/navigator/BottomLogo";
import { useLanguage } from "../contexts/LanguageContext";
import { usePageLoadSound } from "../contexts/SoundContext";
import { get } from "../utils/api";

// Fallback data (MongoDB 연결 실패 시 사용)
const FALLBACK_WRITINGS_DATA = [
  {
    name: "DA: LOGS",
    descriptionKey: "writings.daLogs",
    status: "online",
  },
  {
    name: "Speculative Reality",
    descriptionKey: "writings.speculativeReality",
    status: "offline",
  },
  {
    name: "Thoughts",
    descriptionKey: "writings.thoughts",
    status: "onHold",
  },
];

function Writings() {
  const { t } = useLanguage();

  // MongoDB에서 가져온 데이터 상태
  const [writingsData, setWritingsData] = useState(FALLBACK_WRITINGS_DATA);

  // 페이지 로드 시 사운드 재생 (공통 훅 사용)
  usePageLoadSound(20);

  // MongoDB에서 Writings 데이터 가져오기
  useEffect(() => {
    const fetchWritingsData = async () => {
      try {
        const response = await get("/writings").catch(() => ({ status: "error", data: [] }));

        if (response.status === "ok" && response.data && response.data.length > 0) {
          setWritingsData(response.data);
        } else {
          // 데이터가 없거나 에러 시 fallback 사용
          setWritingsData(FALLBACK_WRITINGS_DATA);
        }
      } catch (error) {
        console.warn("Writings 데이터 로드 실패, 기본값 사용:", error);
        // 에러 시 fallback 데이터 사용
        setWritingsData(FALLBACK_WRITINGS_DATA);
      }
    };

    fetchWritingsData();
  }, []);

  // Memoized section title
  const sectionTitle = useMemo(
    () => t("nav.writings").toUpperCase(),
    [t]
  );

  return (
    <div className="about-page">
      <Navigator />
      <div className="projects-section">
        <Section title={sectionTitle} />
        <div className="objects-container">
          {writingsData.map((item, index) => (
            <Object
              key={`writing-${item.name}-${index}`}
              name={item.name}
              description={t(item.descriptionKey)}
              status={item.status}
            />
          ))}
        </div>
      </div>
      <BottomLogo />
    </div>
  );
}

export default Writings;

