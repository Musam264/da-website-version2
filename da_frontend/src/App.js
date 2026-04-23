import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import "@fontsource/inter";
import { ThemeProvider } from "./contexts/ThemeContext";
import { LanguageProvider } from "./contexts/LanguageContext";
import { FontProvider } from "./contexts/FontContext";
import { SoundProvider } from "./contexts/SoundContext";
import { AuthProvider } from "./contexts/AuthContext";
import About from "./pages/about";
import Contact from "./pages/contact";
import Writings from "./pages/writings";
import Works from "./pages/works";
import Login from "./pages/login";
import Signup from "./pages/signup";
import MyPage from "./pages/mypage";
import MusicTest from "./pages/music-test";
import { healthCheck } from "./utils/api";

function App() {
  // FastAPI 서버 연결 확인 (개발용)
  useEffect(() => {
    const checkServer = async () => {
      try {
        const response = await healthCheck();
        console.log("FastAPI 서버 연결 성공:", response);
      } catch (error) {
        console.warn("FastAPI 서버 연결 실패:", error.message);
        console.warn("FastAPI 서버가 실행 중인지 확인하세요: uvicorn main:app --reload");
      }
    };
    
    checkServer();
  }, []);

  return (
    <BrowserRouter>
      <SoundProvider>
        <LanguageProvider>
          <ThemeProvider>
            <FontProvider>
              <AuthProvider>
                <Routes>
                  <Route path="/da" element={<About />} />
                  <Route path="/writings" element={<Writings />} />
                  <Route path="/works" element={<Works />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/signup" element={<Signup />} />
                  <Route path="/mypage" element={<MyPage />} />
                  <Route path="/music-test" element={<MusicTest />} />
                  <Route path="/" element={<Navigate to="/da" replace />} />
                  <Route path="*" element={<Navigate to="/da" replace />} />
                </Routes>
              </AuthProvider>
            </FontProvider>
          </ThemeProvider>
        </LanguageProvider>
      </SoundProvider>
    </BrowserRouter>
  );
}

export default App;
