import React from "react";
import Navigator from "../components/navigator/navigator";
import BottomLogo from "../components/navigator/BottomLogo";
import { useMusicPlayer } from "../utils/music-test-function";

// 하드코딩된 유튜브 영상 ID 목록 (테스트용)
const TEST_VIDEOS = [
  { id: "l0WArCNh6G0", title: "Test Video 1" },
  { id: "mn2WMDcRSHI", title: "Test Video 2" },
  // 여기에 더 추가 가능
];

function MusicTest() {
  // 재생 기능 훅 사용
  const {
    currentVideoId,
    isPlaying,
    iframeRef,
    play,
    pause,
    stop,
    changeVideo,
    getEmbedUrl,
  } = useMusicPlayer(TEST_VIDEOS[0].id);

  return (
    <div className="about-page">
      <Navigator />
      <div style={{ padding: "2rem", maxWidth: "1200px", margin: "0 auto" }}>
        <h1 style={{ marginBottom: "2rem", fontSize: "2rem" }}>
          유튜브 재생 테스트
        </h1>

        {/* 비디오 선택 버튼 */}
        <div style={{ marginBottom: "2rem" }}>
          <h2 style={{ marginBottom: "1rem" }}>비디오 선택:</h2>
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            {TEST_VIDEOS.map((video) => (
              <button
                key={video.id}
                onClick={() => changeVideo(video.id)}
                style={{
                  padding: "0.5rem 1rem",
                  backgroundColor:
                    currentVideoId === video.id ? "#007bff" : "#f0f0f0",
                  color: currentVideoId === video.id ? "white" : "black",
                  border: "1px solid #ccc",
                  borderRadius: "4px",
                  cursor: "pointer",
                }}
              >
                {video.title}
              </button>
            ))}
          </div>
        </div>

        {/* 유튜브 플레이어 (숨김 - 오디오만 재생) */}
        <div
          style={{
            position: "fixed",
            top: "-9999px",
            left: "-9999px",
            width: "1px",
            height: "1px",
            overflow: "hidden",
            opacity: 0,
            pointerEvents: "none",
            zIndex: -1,
          }}
        >
          <iframe
            ref={iframeRef}
            style={{
              width: "1px",
              height: "1px",
              border: "none",
            }}
            src={getEmbedUrl(currentVideoId)}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title="YouTube video player"
          />
        </div>
        
        {/* 오디오만 재생 중임을 표시 */}
        <div
          style={{
            padding: "1rem",
            backgroundColor: "#e7f3ff",
            borderRadius: "4px",
            marginBottom: "2rem",
            textAlign: "center",
          }}
        >
          <p style={{ margin: 0, fontSize: "1.1rem" }}>
            🎵 오디오 재생 모드 (영상 숨김)
          </p>
        </div>

        {/* 재생 컨트롤 */}
        <div style={{ display: "flex", gap: "1rem", marginBottom: "2rem" }}>
          <button
            onClick={play}
            disabled={isPlaying}
            style={{
              padding: "0.75rem 1.5rem",
              backgroundColor: "#28a745",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: isPlaying ? "not-allowed" : "pointer",
              opacity: isPlaying ? 0.6 : 1,
            }}
          >
            재생
          </button>
          <button
            onClick={pause}
            disabled={!isPlaying}
            style={{
              padding: "0.75rem 1.5rem",
              backgroundColor: "#ffc107",
              color: "black",
              border: "none",
              borderRadius: "4px",
              cursor: !isPlaying ? "not-allowed" : "pointer",
              opacity: !isPlaying ? 0.6 : 1,
            }}
          >
            일시정지
          </button>
          <button
            onClick={stop}
            style={{
              padding: "0.75rem 1.5rem",
              backgroundColor: "#dc3545",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            정지
          </button>
        </div>

        {/* 현재 비디오 정보 */}
        <div
          style={{
            padding: "1rem",
            backgroundColor: "#f8f9fa",
            borderRadius: "4px",
          }}
        >
          <p>
            <strong>현재 비디오 ID:</strong> {currentVideoId}
          </p>
          <p>
            <strong>상태:</strong> {isPlaying ? "재생 중" : "정지"}
          </p>
        </div>
      </div>
      <BottomLogo />
    </div>
  );
}

export default MusicTest;

