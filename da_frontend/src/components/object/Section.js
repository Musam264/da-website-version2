import React, { useMemo } from "react";
import { daStar, daStarWhite } from "../../assets/images";
import { useTheme } from "../../contexts/ThemeContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { useFont } from "../../contexts/FontContext";

const Section = React.memo(({ title = "PROJECTS" }) => {
  const { theme } = useTheme();
  const { language } = useLanguage();
  const { font } = useFont();

  const starIconSrc = useMemo(
    () => (theme === "black" ? daStarWhite : daStar),
    [theme]
  );
  const imageKey = useMemo(
    () => `${theme}-${language}-${font}`,
    [theme, language, font]
  );

  return (
    <div className="selection">
      <img 
        key={imageKey}
        className="selection__icon" 
        src={starIconSrc} 
        alt="" 
      />
      <div className="selection__title-group">
        <div className="selection__title">{title}</div>
      </div>
      <div className="selection__divider"></div>
    </div>
  );
});
Section.displayName = "Section";

export default Section;
