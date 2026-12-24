import React, { useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { useCustomization } from "../state/customization";
import Flat from "../components/House/Flat";
import SceneLighting from "../components/Lighting/SceneLighting";
import DesktopCamera from "../components/Camera/DesktopCamera";
import DesktopFeatures, { DesktopTopViewButton } from "./DesktopFeatures";
import WallPanel from "../components/Customization/WallPanel";
import FurniturePanel from "../components/Customization/FurniturePanel";
import FlooringPanel from "../components/Customization/FlooringPanel";
import LightingPanel from "../components/Lighting/LightingPanel";
import ResetCustomization from "../components/Customization/ResetCustomization";
import RoomBookmarkBar from "../components/Camera/RoomBookmarkBar";
import ShareLinkButton from "../components/Share/ShareLinkButton";
import DesktopIntroVideo from "./DesktopIntroVideo";
import TourCaptureDirector, { TourCaptureOverlay } from "./TourCaptureDirector";
import "./DesktopApp.css";
import "./DesktopControls.css";

const DESKTOP_PANELS = [
  ["walls", WallPanel],
  ["furniture", FurniturePanel],
  ["flooring", FlooringPanel],
  ["lighting", LightingPanel],
];

function isCaptureMode() {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("capture") === "1";
}

function shouldPlayIntro() {
  if (typeof window === "undefined") return false;
  if (isCaptureMode()) return false;
  const hasSharedConfig = new URLSearchParams(window.location.search).has("config");
  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  return !hasSharedConfig && !prefersReducedMotion;
}

export default function DesktopApp() {
  const { mode, setMode, activePanel, setActivePanel } = useCustomization();
  const [captureMode] = useState(isCaptureMode);
  const [captureOverlay, setCaptureOverlay] = useState(null);
  const [introActive, setIntroActive] = useState(shouldPlayIntro);
  const [featuresOpen, setFeaturesOpen] = useState(false);
  const [topView, setTopView] = useState(false);
  const placementRef = useRef(null);
  const resolvePosition = (item, position) => placementRef.current?.resolveMove(item, position) ?? position;
  const canPlace = (item) => placementRef.current?.canPlace(item) ?? true;
  const detailPanelOpen = ["walls", "furniture", "flooring", "lighting"].includes(activePanel);
  const featuresExpanded = featuresOpen || detailPanelOpen;
  const closePanel = () => {
    setActivePanel(null);
    setFeaturesOpen(true);
  };
  const changeMode = (nextMode) => {
    setTopView(false);
    setActivePanel(null);
    setFeaturesOpen(false);
    setMode(nextMode);
  };

  return (
    <div className="desktop-app-root">
      {/* 3D Canvas Scene */}
      <div className="desktop-canvas-container">
        <Canvas
          frameloop={introActive ? "demand" : "always"}
          camera={{
            position: mode === "walkthrough" ? [2.4, 1.6, 7.2] : [10, 8, 10],
            fov: mode === "walkthrough" ? 60 : 45,
          }}
          shadows
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: "high-performance",
            preserveDrawingBuffer: captureMode,
          }}
        >
          <SceneLighting />
          <Flat topView={topView} placementRef={placementRef} />
          {!captureMode && <DesktopCamera topView={topView} />}
          {captureMode && (
            <TourCaptureDirector
              setFeaturesOpen={setFeaturesOpen}
              setTopView={setTopView}
              onOverlayUpdate={setCaptureOverlay}
            />
          )}
        </Canvas>
      </div>

      <div className="desktop-ui-layer" aria-hidden={introActive} inert={introActive}>
      {/* Desktop Header */}
      <header className="desktop-header">
        <div className="desktop-brand-group">
          <span className="desktop-brand-title">The Grand Flat</span>
          <span className="desktop-brand-subtitle">Architectural 3D Configurator</span>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="desktop-mode-switcher" role="group" aria-label="View modes" style={{ "--mode-index": mode === "orbit360" ? 2 : mode === "walkthrough" || mode === "customization" ? 1 : 0 }}>
          <button
            className={`mode-pill-btn mode-orbit ${mode === "orbit" ? "active" : ""}`}
            onClick={() => changeMode("orbit")}
            aria-pressed={mode === "orbit"}
          >
            <span>Orbit Overview</span>
          </button>
          <button
            className={`mode-pill-btn mode-explore ${mode === "walkthrough" || mode === "customization" ? "active" : ""}`}
            onClick={() => changeMode(mode === "customization" ? "walkthrough" : "customization")}
            aria-label="Switch between Explore and Edit mode"
            aria-pressed={mode === "walkthrough" || mode === "customization"}
          >
            <span>Explore &amp; Edit</span>
          </button>
          <button
            className={`mode-pill-btn mode-aerial ${mode === "orbit360" ? "active" : ""}`}
            onClick={() => changeMode("orbit360")}
            aria-pressed={mode === "orbit360"}
          >
            <span>360° Aerial</span>
          </button>
        </div>
      </header>

      <div className="desktop-share-action"><ShareLinkButton /></div>
      <DesktopTopViewButton active={topView} onToggle={() => setTopView((active) => !active)} />

      {topView && (
        <div className="desktop-top-view-hint" role="status">
          Top View · Drag furniture to move · Scroll to zoom · Right-drag to pan · Ceiling hidden temporarily
        </div>
      )}

      {/* Desktop Walkthrough Instruction Hint */}
      {!topView && (mode === "walkthrough" || mode === "customization") && (
        <div className="desktop-controls-banner">
          <span>
            Move: <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or Arrow Keys
          </span>
          <span>•</span>
          <span>Double-click canvas to look with mouse (<kbd>ESC</kbd> to exit)</span>
        </div>
      )}

      <div className={`desktop-fly-dock${mode === "orbit" && !topView ? " is-open" : ""}`} aria-hidden={mode !== "orbit" || topView} inert={mode !== "orbit" || topView}>
        <RoomBookmarkBar />
      </div>

      {/* Keep drawers mounted so closing and switching can finish their transitions. */}
      {DESKTOP_PANELS.map(([id, Panel]) => {
        const isOpen = activePanel === id;
        return (
          <div key={id} className={`desktop-feature-drawer${isOpen ? " is-open" : ""}`} aria-hidden={!isOpen} inert={!isOpen}>
            <Panel onClose={closePanel} {...(id === "lighting" ? { isDesktop: true } : {})}
              {...(id === "furniture" ? { topView, resolvePosition, canPlace } : {})} />
          </div>
        );
      })}

      <DesktopFeatures
        open={featuresExpanded}
        onToggle={() => {
          if (featuresExpanded) setActivePanel(null);
          setFeaturesOpen(!featuresExpanded);
        }}
        onOpen={() => setFeaturesOpen(true)}
      />

      {/* Reset Confirmation Dialog */}
      <ResetCustomization />
      </div>

      {introActive && <DesktopIntroVideo onFinish={() => setIntroActive(false)} />}
      {captureMode && <TourCaptureOverlay state={captureOverlay} />}
    </div>
  );
}
