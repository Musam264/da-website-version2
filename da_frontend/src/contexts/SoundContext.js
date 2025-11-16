import React, { createContext, useContext, useRef, useEffect, useMemo } from "react";
import { useLocation } from "react-router-dom";
// 언어별 사운드 (do 파일만 사용, 나머지는 피치 조절로 생성)
import doSound from "../assets/sounds/languages/do.mp3";
// UI 전환 사운드
import clickSound from "../assets/sounds/ui/click.mp3";
import fontSwitching from "../assets/sounds/ui/fontswitching.mp3";
import fontSwitchingPixel from "../assets/sounds/ui/fontswitching_pixel.mp3";
import colorSwitch from "../assets/sounds/ui/colorswitch.mp3";
import clickNegativeSound from "../assets/sounds/ui/click_negative.mp3";
// 링크별 사운드
import daSound from "../assets/sounds/links/da.mp3";
import writingsSound from "../assets/sounds/links/writings.mp3";
import worksSound from "../assets/sounds/links/works.mp3";
import contactSound from "../assets/sounds/links/contact.mp3";
import loginSound from "../assets/sounds/links/login.mp3";
import mypageSound from "../assets/sounds/links/Mypage.mp3";
import signupSound from "../assets/sounds/links/Singup.mp3";

const SoundContext = createContext();

// 마스터 볼륨 (전체 볼륨 조절)
// Web Audio API 사용 시: 1.0 이상 가능 (1.0 = 100%, 2.0 = 200% 등)
// HTML5 Audio fallback 시: 1.0으로 제한됨
const MASTER_VOLUME = 2.2;

// 볼륨 설정 상수
const VOLUME = {
  CLICK: 0.1,
  FONT_SWITCH: 1.2,
  COLOR_SWITCH: 1.2,
  LINK: 0.4, // 링크별 사운드 볼륨 (한 곳에서 관리)
  LANGUAGE: 0.4, // 언어 전환 사운드 볼륨
};

// 피치 조절 설정 상수
const PITCH = {
  BLACK_COLOR_SWITCH: 0.9, // black 전환 시 컬러 전환음 피치 (1.0 = 원본, 0.75 = 약 반음 낮춤, 낮을수록 더 낮은 피치)
  LANGUAGE_SWITCH_BASE: 1, // 언어 변경 시 기본 피치 배수
  // 도레미파솔 피치 (do를 기준으로 정확한 음계 간격 적용, LANGUAGE_SWITCH_BASE와 곱하여 사용)
  // 12평균율 기준: 2^(반음수/12) * LANGUAGE_SWITCH_BASE
  get DO() { return 1.0 * this.LANGUAGE_SWITCH_BASE; },                    // C (기준)
  get RE() { return Math.pow(2, 2/12) * this.LANGUAGE_SWITCH_BASE; },     // D (한음 높음)
  get MI() { return Math.pow(2, 4/12) * this.LANGUAGE_SWITCH_BASE; },     // E (2음 높음)
  get FA() { return Math.pow(2, 5/12) * this.LANGUAGE_SWITCH_BASE; },     // F (2.5음 높음)
  get SO() { return Math.pow(2, 7/12) * this.LANGUAGE_SWITCH_BASE; },     // G (3.5음 높음)
};

// 사운드 설정 정의
const SOUND_CONFIG = {
  click: { file: clickSound, volume: VOLUME.CLICK },
  clickNegative: { file: clickNegativeSound, volume: VOLUME.CLICK },
  fontSwitch: { file: fontSwitching, volume: VOLUME.FONT_SWITCH },
  fontSwitchPixel: { file: fontSwitchingPixel, volume: VOLUME.FONT_SWITCH },
  colorSwitch: { file: colorSwitch, volume: VOLUME.COLOR_SWITCH },
  // 링크별 사운드
  da: { file: daSound, volume: VOLUME.LINK },
  writings: { file: writingsSound, volume: VOLUME.LINK },
  works: { file: worksSound, volume: VOLUME.LINK },
  contact: { file: contactSound, volume: VOLUME.LINK },
  login: { file: loginSound, volume: VOLUME.LINK },
  mypage: { file: mypageSound, volume: VOLUME.LINK },
  signup: { file: signupSound, volume: VOLUME.LINK },
  // 언어별 사운드 (do 파일만 사용)
  do: { file: doSound, volume: VOLUME.LANGUAGE },
  // re, mi, fa, so는 do 파일을 피치 조절하여 생성
  re: { file: doSound, volume: VOLUME.LANGUAGE },
  mi: { file: doSound, volume: VOLUME.LANGUAGE },
  fa: { file: doSound, volume: VOLUME.LANGUAGE },
  so: { file: doSound, volume: VOLUME.LANGUAGE },
};

// 언어별 사운드 매핑
const LANGUAGE_SOUND_MAP = {
  en: "do",
  ko: "re",
  ja: "mi",
  es: "fa",
  fr: "so",
};

// 언어별 피치 매핑 (상수로 미리 계산)
const LANGUAGE_PITCH_MAP = {
  do: () => PITCH.DO,
  re: () => PITCH.RE,
  mi: () => PITCH.MI,
  fa: () => PITCH.FA,
  so: () => PITCH.SO,
};

// 링크별 사운드 매핑
const LINK_SOUND_MAP = {
  "/da": "da",
  "/": "da",
  "": "da",
  "/writings": "writings",
  "/works": "works",
  "/contact": "contact",
  "/login": "login",
  "/mypage": "mypage",
  "/signup": "signup",
};

export function SoundProvider({ children }) {
  // 모든 사운드를 Map으로 관리 (메모리 최적화)
  const audioMapRef = useRef(new Map());
  const audioContextRef = useRef(null);
  const gainNodesRef = useRef(new Map());
  const audioBuffersRef = useRef(new Map()); // AudioBuffer 저장 (피치 조절용)

  useEffect(() => {
    // cleanup 함수에서 사용할 ref 값들을 effect 내부에서 변수에 저장
    const audioMap = audioMapRef.current;
    const gainNodes = gainNodesRef.current;
    const audioBuffers = audioBuffersRef.current;
    
    // Web Audio API 초기화 (1 이상 볼륨 지원)
    let audioContext = null;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioContext = new AudioContextClass();
      audioContextRef.current = audioContext;
    } catch (error) {
      console.warn("Web Audio API not supported, falling back to HTML5 Audio");
    }

    // 모든 사운드 오디오 객체를 동적으로 생성
    Object.entries(SOUND_CONFIG).forEach(([key, config]) => {
      const audio = new Audio(config.file);
      audio.preload = "auto";
      
      // Web Audio API로 볼륨 제어 (1 이상 지원)
      if (audioContext) {
        try {
          const source = audioContext.createMediaElementSource(audio);
          const gainNode = audioContext.createGain();
          gainNode.gain.value = config.volume * MASTER_VOLUME; // 마스터 볼륨 적용
          source.connect(gainNode);
          gainNode.connect(audioContext.destination);
          gainNodes.set(key, gainNode);
          
          // colorSwitch 및 do 파일은 AudioBuffer로도 로드 (피치 조절용)
          // re, mi, fa, so는 do 파일의 피치를 조절하여 사용
          if (key === "colorSwitch" || key === "do") {
            fetch(config.file)
              .then(response => response.arrayBuffer())
              .then(arrayBuffer => audioContext.decodeAudioData(arrayBuffer))
              .then(audioBuffer => {
                audioBuffers.set(key, audioBuffer);
                // do 파일 로드 시 re, mi, fa, so도 같은 AudioBuffer를 공유
                if (key === "do") {
                  audioBuffers.set("re", audioBuffer);
                  audioBuffers.set("mi", audioBuffer);
                  audioBuffers.set("fa", audioBuffer);
                  audioBuffers.set("so", audioBuffer);
                }
              })
              .catch(error => {
                console.warn(`Failed to load audio buffer for "${key}":`, error);
              });
          }
        } catch (error) {
          // 이미 연결된 경우 등 에러 처리
          console.warn(`Failed to create gain node for "${key}":`, error);
          audio.volume = Math.min(config.volume * MASTER_VOLUME, 1); // 마스터 볼륨 적용
        }
      } else {
        // HTML5 Audio API 사용 (1 이하만 가능)
        audio.volume = Math.min(config.volume * MASTER_VOLUME, 1); // 마스터 볼륨 적용
      }
      
      audioMap.set(key, audio);
    });

    return () => {
      // 모든 오디오 객체 정리
      audioMap.forEach((audio) => {
        audio.pause();
        audio.src = "";
      });
      audioMap.clear();
      gainNodes.clear();
      audioBuffers.clear();
      
      // AudioContext 정리
      if (audioContext && audioContext.state !== "closed") {
        audioContext.close();
      }
    };
  }, []);

  // AudioBuffer 재생 헬퍼 함수 (중복 제거)
  const playAudioBufferWithPitch = (audioBuffer, pitch, volume, onCleanup) => {
    if (!audioContextRef.current || !audioBuffer) return false;

    const source = audioContextRef.current.createBufferSource();
    const gainNode = audioContextRef.current.createGain();
    
    source.buffer = audioBuffer;
    source.playbackRate.value = pitch;
    gainNode.gain.value = volume * MASTER_VOLUME;
    
    source.connect(gainNode);
    gainNode.connect(audioContextRef.current.destination);
    
    if (audioContextRef.current.state === "suspended") {
      audioContextRef.current.resume();
    }
    
    const originalDuration = audioBuffer.duration;
    source.start(0);
    
    source.onended = () => {
      source.disconnect();
      gainNode.disconnect();
      if (onCleanup) onCleanup();
    };
    
    setTimeout(() => {
      try {
        source.stop();
        source.disconnect();
        gainNode.disconnect();
        if (onCleanup) onCleanup();
      } catch (e) {
        // 이미 종료된 경우 무시
      }
    }, originalDuration * 1000);
    
    return true;
  };

  // 공통 재생 함수 (중복 제거)
  const playSound = (soundKey, options = {}) => {
    const audio = audioMapRef.current.get(soundKey);
    if (!audio) {
      console.warn(`Sound "${soundKey}" not found`);
      return;
    }

    // 모바일 브라우저 호환성을 위해 볼륨 재설정
    if (options.resetVolume !== false) {
      const config = SOUND_CONFIG[soundKey];
      if (config) {
        const finalVolume = config.volume * MASTER_VOLUME;
        const gainNode = gainNodesRef.current.get(soundKey);
        if (gainNode) {
          gainNode.gain.value = finalVolume;
        } else {
          audio.volume = Math.min(finalVolume, 1);
        }
      }
    }

    // 피치 조절 (playbackRate로 제어)
    audio.playbackRate = options.playbackRate ?? 1.0;

    // AudioContext가 suspended 상태면 resume
    if (audioContextRef.current?.state === "suspended") {
      audioContextRef.current.resume();
    }

    audio.currentTime = 0;
    audio.play().catch((error) => {
      console.log(`Audio play failed for "${soundKey}":`, error);
    });
  };

  // 편의 함수들 (기존 API 유지)
  const playClickSound = () => playSound("click");
  const playClickNegativeSound = () => playSound("clickNegative");
  const playFontSwitchSound = (font = null) => {
    // pixel 폰트로 전환할 때는 다른 사운드 재생
    if (font === "galmuri") {
      playSound("fontSwitchPixel");
    } else {
      playSound("fontSwitch");
    }
  };
  const playColorSwitchSound = (color = null) => {
    // black으로 전환할 때는 피치만 낮춤 (길이는 유지)
    if (color === "black") {
      const audioBuffer = audioBuffersRef.current.get("colorSwitch");
      const config = SOUND_CONFIG.colorSwitch;
      
      if (audioBuffer && playAudioBufferWithPitch(
        audioBuffer,
        PITCH.BLACK_COLOR_SWITCH,
        config.volume
      )) {
        return;
      }
    }
    
    // 일반 재생 (white 전환 또는 AudioBuffer가 아직 로드되지 않은 경우)
    playSound("colorSwitch");
  };
  
  // 링크별 사운드
  const playDaLinkSound = () => playSound("da");
  const playWritingsLinkSound = () => playSound("writings");
  const playWorksLinkSound = () => playSound("works");
  const playContactLinkSound = () => playSound("contact");
  const playLoginLinkSound = () => playSound("login");
  const playMypageLinkSound = () => playSound("mypage");
  const playSignupLinkSound = () => playSound("signup");
  
  // 언어별 사운드 (모든 음이 2배 피치 + 음계 간격 적용)
  const playDoSound = () => playLanguageSoundWithPitch("do", PITCH.DO);
  const playReSound = () => playLanguageSoundWithPitch("re", PITCH.RE);
  const playMiSound = () => playLanguageSoundWithPitch("mi", PITCH.MI);
  const playFaSound = () => playLanguageSoundWithPitch("fa", PITCH.FA);
  const playSoSound = () => playLanguageSoundWithPitch("so", PITCH.SO);
  
  // AudioBuffer 동적 로드 함수
  const loadAudioBuffer = (soundKey) => {
    const config = SOUND_CONFIG[soundKey];
    if (!config || !audioContextRef.current) return null;

    return fetch(config.file)
      .then(response => response.arrayBuffer())
      .then(arrayBuffer => audioContextRef.current.decodeAudioData(arrayBuffer))
      .then(audioBuffer => {
        audioBuffersRef.current.set(soundKey, audioBuffer);
        // do 파일 로드 시 re, mi, fa, so도 같은 AudioBuffer를 공유
        if (soundKey === "do") {
          ["re", "mi", "fa", "so"].forEach(key => {
            audioBuffersRef.current.set(key, audioBuffer);
          });
        }
        return audioBuffer;
      })
      .catch(error => {
        console.warn(`Failed to load audio buffer for "${soundKey}":`, error);
        return null;
      });
  };

  // 피치를 조절하여 언어 사운드 재생하는 헬퍼 함수
  const playLanguageSoundWithPitch = (soundKey, pitch) => {
    if (!audioContextRef.current) {
      playSound(soundKey);
      return;
    }

    // do 파일의 AudioBuffer 사용
    let audioBuffer = audioBuffersRef.current.get("do");
    const config = SOUND_CONFIG[soundKey];
    
    if (audioBuffer) {
      // AudioBuffer가 이미 로드된 경우 즉시 재생
      playAudioBufferWithPitch(audioBuffer, pitch, config.volume);
      return;
    }

    // AudioBuffer가 없으면 동적으로 로드 후 재생
    loadAudioBuffer("do").then(audioBuffer => {
      if (audioBuffer) {
        playAudioBufferWithPitch(audioBuffer, pitch, config.volume);
      } else {
        playSound(soundKey);
      }
    });
  };

  // 동적 언어 사운드 재생 함수 (피치 조절 적용 - 모든 음이 2배 피치 + 음계 간격)
  const playLanguageSound = (languageCode) => {
    const soundKey = LANGUAGE_SOUND_MAP[languageCode];
    if (!soundKey) {
      playClickSound();
      return;
    }
    
    const getPitch = LANGUAGE_PITCH_MAP[soundKey];
    if (getPitch) {
      playLanguageSoundWithPitch(soundKey, getPitch());
    } else {
      playSound(soundKey);
    }
  };

  // 동적 링크 사운드 재생 함수
  const playLinkSound = (path) => {
    const soundKey = LINK_SOUND_MAP[path];
    if (soundKey) {
      playSound(soundKey);
    } else {
      playClickSound(); // 기본 사운드
    }
  };

  // 메모이제이션으로 함수 참조 안정화
  // 함수들은 playSound를 통해 안정적으로 참조되므로 dependency array는 비워둠
  const contextValue = useMemo(
    () => ({
      playClickSound,
      playClickNegativeSound,
      playFontSwitchSound,
      playColorSwitchSound,
      playDaLinkSound,
      playWritingsLinkSound,
      playWorksLinkSound,
      playContactLinkSound,
      playLoginLinkSound,
      playMypageLinkSound,
      playSignupLinkSound,
      playDoSound,
      playReSound,
      playMiSound,
      playFaSound,
      playSoSound,
      playLanguageSound,
      playLinkSound,
      playSound, // 직접 접근도 가능
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  return (
    <SoundContext.Provider value={contextValue}>
      {children}
    </SoundContext.Provider>
  );
}

export function useSound() {
  const context = useContext(SoundContext);
  if (!context) {
    throw new Error("useSound must be used within a SoundProvider");
  }
  return context;
}

// 페이지 로드 시 사운드 재생 커스텀 훅
export function usePageLoadSound(delay = 10) {
  const { playLinkSound } = useSound();
  const location = useLocation();

  useEffect(() => {
    // 특정 네비게이션에서 사운드를 비활성화해야 하는 경우(state 플래그로 제어)
    if (location?.state && location.state.suppressLinkSound) {
      return;
    }
    const timer = setTimeout(() => {
      const path = window.location.pathname;
      playLinkSound(path);
    }, delay);

    return () => clearTimeout(timer);
  }, [playLinkSound, delay, location?.state]);
}
