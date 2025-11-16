import React, { useMemo, useState, useEffect } from "react";
import "@fontsource/inter";
import Navigator from "../components/navigator/navigator";
import Section from "../components/object/Section";
import Object from "../components/object/Object";
import BottomLogo from "../components/navigator/BottomLogo";
import {
  aboutPhoto,
  aboutLogo,
  aboutLogoWhite,
  projectMusam,
  projectCtrlShf,
  projectNavb,
} from "../assets/images";
import { useTheme } from "../contexts/ThemeContext";
import { useLanguage } from "../contexts/LanguageContext";
import { usePageLoadSound } from "../contexts/SoundContext";
import { get } from "../utils/api";

// Static image mapping
const IMAGES = {
  musam: projectMusam,
  ctrlShf: projectCtrlShf,
  navb: projectNavb,
};

// Fallback data (MongoDB 연결 실패 시 사용)
const FALLBACK_PROJECTS_DATA = [
  {
    image: IMAGES.musam,
    name: "Musam",
    descriptionKey: "objects.musam",
    date: "2023 →",
    status: "online",
  },
  {
    image: IMAGES.ctrlShf,
    name: "Ctrl + SHF",
    descriptionKey: "objects.ctrlShf",
    date: "2024 → 2025",
    status: "offline",
  },
  {
    image: IMAGES.navb,
    name: "Navb",
    descriptionKey: "objects.navb",
    date: "2025 →",
    status: "onHold",
  },
];

function About() {
  const { theme } = useTheme();
  const { t } = useLanguage();

  // MongoDB에서 가져온 데이터 상태
  const [projectsData, setProjectsData] = useState(FALLBACK_PROJECTS_DATA);

  // 페이지 로드 시 사운드 재생 (공통 훅 사용)
  usePageLoadSound(20);

  // MongoDB에서 Projects 데이터 가져오기
  useEffect(() => {
    const fetchProjectsData = async () => {
      try {
        const response = await get("/projects").catch(() => ({ status: "error", data: [] }));

        if (response.status === "ok" && response.data && response.data.length > 0) {
          // imageKey를 실제 이미지로 매핑
          const mappedData = response.data.map((project) => ({
            ...project,
            image: IMAGES[project.imageKey] || null,  // imageKey로 이미지 매핑
          }));
          setProjectsData(mappedData);
        } else {
          // 데이터가 없거나 에러 시 fallback 사용
          setProjectsData(FALLBACK_PROJECTS_DATA);
        }
      } catch (error) {
        console.warn("프로젝트 데이터 로드 실패, 기본값 사용:", error);
        // 에러 시 fallback 데이터 사용
        setProjectsData(FALLBACK_PROJECTS_DATA);
      }
    };

    fetchProjectsData();
  }, []);

  // Memoized values
  const logoSrc = useMemo(
    () => (theme === "black" ? aboutLogoWhite : aboutLogo),
    [theme]
  );

  // Memoized section titles
  const sectionTitles = useMemo(
    () => ({
      projects: t("nav.projects").toUpperCase(),
      writings: t("nav.writings").toUpperCase(),
      works: t("nav.works").toUpperCase(),
    }),
    [t]
  );

  // MongoDB에서 가져온 Writings 데이터 상태
  const [writingsData, setWritingsData] = useState([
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
  ]);

  // MongoDB에서 가져온 Works 데이터 상태
  const [worksData, setWorksData] = useState([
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
  ]);

  // MongoDB에서 Writings 데이터 가져오기
  useEffect(() => {
    const fetchWritingsData = async () => {
      try {
        const response = await get("/writings").catch(() => ({ status: "error", data: [] }));

        if (response.status === "ok" && response.data && response.data.length > 0) {
          setWritingsData(response.data);
        }
      } catch (error) {
        console.warn("Writings 데이터 로드 실패, 기본값 사용:", error);
      }
    };

    fetchWritingsData();
  }, []);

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
        }
      } catch (error) {
        console.warn("Works 데이터 로드 실패, 기본값 사용:", error);
      }
    };

    fetchWorksData();
  }, []);

  return (
    <div className="about-page">
      <Navigator />
      <main className="about-section">
        <ProfileImage src={aboutPhoto} alt="Portrait of DA" />
        <Description logoSrc={logoSrc} />
      </main>
      <div className="projects-section">
        <Section title={sectionTitles.projects} />
        <div className="objects-container">
          {projectsData.map((item, index) => (
            <Object
              key={`project-${item.name}-${index}`}
              image={item.image}
              name={item.name}
              description={t(item.descriptionKey)}
              date={item.date}
              status={item.status}
            />
          ))}
        </div>
      </div>
      <div className="projects-section">
        <Section title={sectionTitles.writings} />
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
      <div className="works-section">
        <Section title={sectionTitles.works} />
        <div className="objects-container">
          {worksData.map((item, index) => (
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

const ProfileImage = React.memo(({ src, alt }) => {
  return (
    <div className="about-image-wrapper">
      <img className="about-image" src={src} alt={alt} loading="lazy" />
    </div>
  );
});
ProfileImage.displayName = "ProfileImage";

const Description = React.memo(({ logoSrc }) => {
  const { t } = useLanguage();
  const description = useMemo(() => t("about.description"), [t]);
  const tags = useMemo(
    () => ({
      game: t("about.tags.game"),
      application: t("about.tags.application"),
      web: t("about.tags.web"),
      interactiveArt: t("about.tags.interactiveArt"),
    }),
    [t]
  );

  return (
    <section className="about-content" aria-labelledby="about-heading">
      <img className="about-logo" src={logoSrc} alt="DaName logotype" />
      <p
        id="about-heading"
        className="about-description"
        dangerouslySetInnerHTML={{ __html: description }}
      />
      <div className="about-tags" aria-label="Areas of focus">
        <span className="about-tag">{tags.game}</span>
        <span className="about-tag">{tags.application}</span>
        <span className="about-tag">{tags.web}</span>
        <span className="about-tag">{tags.interactiveArt}</span>
      </div>
    </section>
  );
});
Description.displayName = "Description";

export default About;
