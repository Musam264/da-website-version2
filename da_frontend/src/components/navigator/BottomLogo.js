import React, { useMemo } from "react";
import { bottomLogoBlack, bottomLogoWhite } from "../../assets/images";
import { useTheme } from "../../contexts/ThemeContext";

const BottomLogo = React.memo(() => {
  const { theme } = useTheme();
  const logoSrc = useMemo(
    () => (theme === "black" ? bottomLogoWhite : bottomLogoBlack),
    [theme]
  );

  return (
    <div className="bottom-logo-container">
      <img 
        className="bottom-logo" 
        src={logoSrc} 
        alt="DaName logo" 
      />
    </div>
  );
});
BottomLogo.displayName = "BottomLogo";

export default BottomLogo;

