import React, { useCallback, useEffect, useRef, useState } from "react";
import "./DesktopIntroVideo.css";

const VIDEO_SRC = "/videos/grand-flat-intro.mp4";

export default function DesktopIntroVideo({ onFinish }) {
  const videoRef = useRef(null);
  const finishingRef = useRef(false);
  const [exiting, setExiting] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [needsSoundPrompt, setNeedsSoundPrompt] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoReady, setVideoReady] = useState(false);

  const finish = useCallback(() => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    const video = videoRef.current;
    if (video) {
      video.pause();
    }
    setExiting(true);
    window.setTimeout(() => onFinish?.(), 360);
  }, [onFinish]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    // Try playing with audio first; gracefully fall back to muted autoplay if blocked.
    const startPlayback = async () => {
      try {
        video.muted = false;
        video.volume = 0.85;
        await video.play();
        if (!cancelled) {
          setIsMuted(false);
          setNeedsSoundPrompt(false);
        }
      } catch {
        try {
          video.muted = true;
          await video.play();
          if (!cancelled) {
            setIsMuted(true);
            setNeedsSoundPrompt(true);
          }
        } catch {
          if (!cancelled) finish();
        }
      }
    };

    startPlayback();
    return () => {
      cancelled = true;
    };
  }, [finish]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" || event.key === " " || event.key === "Enter") {
        event.preventDefault();
        finish();
      } else if (event.key.toLowerCase() === "m") {
        const video = videoRef.current;
        if (!video) return;
        const nextMuted = !video.muted;
        video.muted = nextMuted;
        setIsMuted(nextMuted);
        if (!nextMuted) {
          video.volume = 0.85;
          setNeedsSoundPrompt(false);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finish]);

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    if (!nextMuted) {
      video.volume = 0.85;
      video.play().catch(() => {});
      setNeedsSoundPrompt(false);
    }
    setIsMuted(nextMuted);
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    setProgress(Math.min(1, video.currentTime / video.duration));
  };

  return (
    <div
      className={`intro-video-backdrop${!videoReady ? " is-loading" : ""}${exiting ? " is-exiting" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="The Grand Flat interactive tour video"
    >
      <video
        ref={videoRef}
        className="intro-video-element"
        src={VIDEO_SRC}
        playsInline
        preload="auto"
        onLoadedData={() => setVideoReady(true)}
        onTimeUpdate={handleTimeUpdate}
        onEnded={finish}
        onError={finish}
      />

      <div className="intro-video-controls">
        <button
          type="button"
          className={`intro-video-sound${needsSoundPrompt && isMuted ? " is-pulsing" : ""}`}
          onClick={toggleSound}
          aria-label={isMuted ? "Unmute tour audio" : "Mute tour audio"}
        >
          {isMuted ? (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                <path d="m22 9-6 6M16 9l6 6" />
              </svg>
              <span>{needsSoundPrompt ? "Tap for Sound" : "Muted"}</span>
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                <path d="M19 5a9.5 9.5 0 0 1 0 14" />
              </svg>
              <span>Sound On</span>
            </>
          )}
        </button>

        <button
          type="button"
          className="intro-video-skip"
          onClick={finish}
        >
          <span>Skip</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 5l10 7-10 7V5Z" />
            <path d="M19 5v14" />
          </svg>
        </button>
      </div>

      <div className="intro-video-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${progress})` }} />
      </div>
    </div>
  );
}
