import { useState, useRef, useCallback } from "react";

/**
 * 유튜브 음악 재생 기능을 제공하는 커스텀 훅
 * @param {string} initialVideoId - 초기 비디오 ID
 * @returns {object} 재생 제어 함수 및 상태
 */
export function useMusicPlayer(initialVideoId) {
  const [currentVideoId, setCurrentVideoId] = useState(initialVideoId);
  const [isPlaying, setIsPlaying] = useState(false);
  const iframeRef = useRef(null);

  /**
   * 유튜브 임베드 URL 생성 (오디오만 재생, 영상 숨김)
   * @param {string} videoId - 유튜브 비디오 ID
   * @returns {string} 임베드 URL
   */
  const getEmbedUrl = useCallback((videoId) => {
    return `https://www.youtube.com/embed/${videoId}?enablejsapi=1&origin=${window.location.origin}&controls=0&showinfo=0&modestbranding=1&rel=0&autoplay=0`;
  }, []);

  /**
   * 유튜브 플레이어에 명령 전송
   * @param {string} func - 실행할 함수명 (playVideo, pauseVideo, stopVideo 등)
   */
  const sendCommand = useCallback((func) => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({
          event: "command",
          func: func,
        }),
        "*"
      );
    }
  }, []);

  /**
   * 재생
   */
  const play = useCallback(() => {
    sendCommand("playVideo");
    setIsPlaying(true);
  }, [sendCommand]);

  /**
   * 일시정지
   */
  const pause = useCallback(() => {
    sendCommand("pauseVideo");
    setIsPlaying(false);
  }, [sendCommand]);

  /**
   * 정지
   */
  const stop = useCallback(() => {
    sendCommand("stopVideo");
    setIsPlaying(false);
  }, [sendCommand]);

  /**
   * 비디오 변경
   * @param {string} videoId - 새로운 비디오 ID
   */
  const changeVideo = useCallback((videoId) => {
    setCurrentVideoId(videoId);
    setIsPlaying(false);
    // 비디오가 변경되면 iframe src를 업데이트해야 함
    if (iframeRef.current) {
      iframeRef.current.src = getEmbedUrl(videoId);
    }
  }, [getEmbedUrl]);

  return {
    // 상태
    currentVideoId,
    isPlaying,
    iframeRef,
    
    // 함수
    play,
    pause,
    stop,
    changeVideo,
    getEmbedUrl,
  };
}

