import React, { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { useCustomization } from "../state/customization";
import Flat from "../components/House/Flat";
import SceneLighting from "../components/Lighting/SceneLighting";
import DesktopCamera from "../components/Camera/DesktopCamera";
import CustomizationToolbar from "../components/Customization/CustomizationToolbar";
import WallPanel from "../components/Customization/WallPanel";
import FurniturePanel from "../components/Customization/FurniturePanel";
import FlooringPanel from "../components/Customization/FlooringPanel";
import LightingPanel from "../components/Lighting/LightingPanel";
import ResetCustomization from "../components/Customization/ResetCustomization";
import RoomBookmarkBar from "../components/Camera/RoomBookmarkBar";
import DesktopIntroTour from "./DesktopIntroTour";
import "./DesktopApp.css";

function shouldPlayIntro() {
  if (typeof window === "undefined") return false;
  const hasSharedConfig = new URLSearchParams(window.location.search).has("config");
  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  return !hasSharedConfig && !prefersReducedMotion;
}

export default function DesktopApp() {
  const { mode, setMode, activePanel, setActivePanel } = useCustomization();
  const [introActive, setIntroActive] = useState(shouldPlayIntro);

  return (
    <div className="desktop-app-root">
      {/* 3D Canvas Scene */}
      <div className="desktop-canvas-container">
        <Canvas
          camera={{
            position: mode === "walkthrough" ? [2.4, 1.6, 7.2] : [10, 8, 10],
            fov: mode === "walkthrough" ? 60 : 45,
          }}
          shadows
          gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        >
          <SceneLighting />
          <Flat />
          <DesktopCamera />
          {introActive && <DesktopIntroTour onFinish={() => setIntroActive(false)} />}
        </Canvas>
      </div>

      <div className={`desktop-ui-layer${introActive ? " is-intro-hidden" : ""}`} aria-hidden={introActive}>
      {/* Desktop Header */}
      <header className="desktop-header">
        <div className="desktop-brand-group">
          <span className="desktop-brand-title">The Grand Flat</span>
          <span className="desktop-brand-subtitle">Architectural 3D Configurator</span>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="desktop-mode-switcher">
          <button
            className={`mode-pill-btn mode-orbit ${mode === "orbit" ? "active" : ""}`}
            onClick={() => setMode("orbit")}
          >
            <span>Orbit Overview</span>
          </button>
          <button
            className={`mode-pill-btn mode-explore ${mode === "walkthrough" || mode === "customization" ? "active" : ""}`}
            onClick={() => setMode(mode === "customization" ? "walkthrough" : "customization")}
            aria-label="Switch between Explore and Edit mode"
          >
            <span>Explore &amp; Edit</span>
          </button>
          <button
            className={`mode-pill-btn mode-aerial ${mode === "orbit360" ? "active" : ""}`}
            onClick={() => setMode("orbit360")}
          >
            <span>360° Aerial</span>
          </button>
        </div>
      </header>

      {/* Desktop Walkthrough Instruction Hint */}
      {(mode === "walkthrough" || mode === "customization") && (
        <div className="desktop-controls-banner">
          <span>
            Move: <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or Arrow Keys
          </span>
          <span>•</span>
          <span>Double-click canvas to look with mouse (<kbd>ESC</kbd> to exit)</span>
        </div>
      )}

      {mode === "orbit" && !activePanel && <RoomBookmarkBar />}

      {/* Customization Floating Panels */}
      {activePanel === "walls" && (
        <WallPanel onClose={() => setActivePanel(null)} />
      )}
      {activePanel === "furniture" && (
        <FurniturePanel onClose={() => setActivePanel(null)} />
      )}
      {activePanel === "flooring" && (
        <FlooringPanel onClose={() => setActivePanel(null)} />
      )}
      {activePanel === "lighting" && (
        <LightingPanel isDesktop={true} onClose={() => setActivePanel(null)} />
      )}

      {/* Floating Customization Toolbar */}
      <CustomizationToolbar isDesktop={true} />

      {/* Reset Confirmation Dialog */}
      <ResetCustomization />
      </div>

      {introActive && (
        <div className="desktop-intro-overlay" aria-label="Property introduction tour">
          <div className="desktop-intro-title">
            <span>PRIVATE INTERACTIVE TOUR</span>
            <h1>Step inside what’s next.</h1>
          </div>
          <button className="desktop-intro-skip" type="button" onClick={() => window.dispatchEvent(new Event("desktop-intro-skip"))}>
            Skip Tour
          </button>
        </div>
      )}
    </div>
  );
}
