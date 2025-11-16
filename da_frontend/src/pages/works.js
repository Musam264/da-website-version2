import React, { useMemo, useState, useEffect } from "react";
import Navigator from "../components/navigator/navigator";
import Section from "../components/object/Section";
import Object from "../components/object/Object";
import BottomLogo from "../components/navigator/BottomLogo";
import {
  projectMusam,
  projectCtrlShf,
  projectNavb,
  daStar,
  daStarWhite,
} from "../assets/images";
import { useTheme } from "../contexts/ThemeContext";
import { useLanguage } from "../contexts/LanguageContext";
import { useFont } from "../contexts/FontContext";
import { usePageLoadSound, useSound } from "../contexts/SoundContext";
import { get } from "../utils/api";

// Static image mapping
const IMAGES = {
  musam: projectMusam,
  ctrlShf: projectCtrlShf,
  navb: projectNavb,
};

// Fallback data (MongoDB 연결 실패 시 사용)
const FALLBACK_WORKS_DATA = [
  {
    image: IMAGES.musam,
    name: "Musam",
    descriptionKey: "objects.musam",
    date: "2023",
    status: "online",
  },
  {
    image: IMAGES.ctrlShf,
    name: "Ctrl + SHF",
    descriptionKey: "objects.ctrlShf",
    date: "2024",
    status: "offline",
  },
  {
    image: IMAGES.navb,
    name: "Navb",
    descriptionKey: "objects.navb",
    date: "2025",
    status: "onHold",
  },
  {
    image: IMAGES.musam,
    name: "Work 4",
    descriptionKey: "objects.musam",
    date: "2023",
    status: "online",
  },
  {
    image: IMAGES.ctrlShf,
    name: "Work 5",
    descriptionKey: "objects.ctrlShf",
    date: "2024",
    status: "offline",
  },
  {
    image: IMAGES.navb,
    name: "Work 6",
    descriptionKey: "objects.navb",
    date: "2025",
    status: "onHold",
  },
];

function Works() {
  const { theme } = useTheme();
  const { language, t } = useLanguage();
  const { font } = useFont();
  const { playClickSound } = useSound();
  const [selectedYear, setSelectedYear] = useState(null); // null = 모든 년도 표시

  // MongoDB에서 가져온 데이터 상태
  const [worksData, setWorksData] = useState(FALLBACK_WORKS_DATA);

  // 페이지 로드 시 사운드 재생 (공통 훅 사용)
  usePageLoadSound(20);

  // MongoDB에서 Works 데이터 가져오기
  useEffect(() => {
    const fetchWorksData = async () => {
      try {
        const response = await get("/works").catch(() => ({ status: "error", data: [] }));

        if (response.status === "ok" && response.data && response.data.length > 0) {
          // imageKey를 실제 이미지로 매핑
          const mappedData = response.data.map((work) => ({
            ...work,
            image: IMAGES[work.imageKey] || null,  // imageKey로 이미지 매핑
          }));
          setWorksData(mappedData);
        } else {
          // 데이터가 없거나 에러 시 fallback 사용
          setWorksData(FALLBACK_WORKS_DATA);
        }
      } catch (error) {
        console.warn("Works 데이터 로드 실패, 기본값 사용:", error);
        // 에러 시 fallback 데이터 사용
        setWorksData(FALLBACK_WORKS_DATA);
      }
    };

    fetchWorksData();
  }, []);

  // Memoized section title
  const sectionTitle = useMemo(
    () => t("nav.works").toUpperCase(),
    [t]
  );

  // Extract unique years from worksData
  const availableYears = useMemo(() => {
    const years = worksData.map((item) => item.date);
    return Array.from(new Set(years)).sort((a, b) => b.localeCompare(a)); // 내림차순 정렬
  }, [worksData]);

  // Filter works by selected year
  const filteredWorks = useMemo(() => {
    if (selectedYear === null) {
      return worksData;
    }
    return worksData.filter((item) => item.date === selectedYear);
  }, [worksData, selectedYear]);

  // Memoized star icon source
  const starIconSrc = useMemo(
    () => (theme === "black" ? daStarWhite : daStar),
    [theme]
  );

  return (
    <div className="about-page">
      <Navigator />
      <div className="works-section">
        <Section title={sectionTitle} />
        <div className="works-filter">
          <button
            className={`works-filter-button ${selectedYear === null ? "works-filter-button--active" : ""}`}
            onClick={() => {
              playClickSound();
              setSelectedYear(null);
            }}
          >
            {selectedYear === null && (
              <img
                key={`${theme}-${language}-${font}`}
                className="works-filter-star"
                src={starIconSrc}
                alt=""
                aria-hidden="true"
              />
            )}
            All
          </button>
          {availableYears.map((year) => (
            <button
              key={year}
              className={`works-filter-button ${selectedYear === year ? "works-filter-button--active" : ""}`}
              onClick={() => {
                playClickSound();
                setSelectedYear(year);
              }}
            >
              {selectedYear === year && (
                <img
                  key={`${theme}-${language}-${font}`}
                  className="works-filter-star"
                  src={starIconSrc}
                  alt=""
                  aria-hidden="true"
                />
              )}
              {year}
            </button>
          ))}
        </div>
        <div className="objects-container" key={selectedYear || "all"}>
          {filteredWorks.map((item, index) => (
            <Object
              key={`work-${item.name}-${index}`}
              image={item.image}
              name={item.name}
              description={t(item.descriptionKey)}
              date={item.date}
              status={item.status}
            />
          ))}
        </div>
      </div>
      <BottomLogo />
    </div>
  );
}

export default Works;

