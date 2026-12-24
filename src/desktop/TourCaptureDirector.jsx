import React, { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useCustomization } from "../state/customization";
import {
  CAMERA_KEYFRAMES,
  CAPTIONS,
  FLOOR_SEQUENCE,
  LIGHTING_SEQUENCE,
  STAGED_FURNITURE,
  TOUR_DURATION,
  TOUR_FPS,
  WALL_SEQUENCE,
} from "./tourTimeline";

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-6, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getActiveStep(list, t) {
  let chosen = list[0];
  for (const item of list) {
    if (t >= item.at) chosen = item;
    else break;
  }
  return chosen;
}

function sampleCamera(t) {
  const clamped = Math.max(0, Math.min(TOUR_DURATION, t));
  if (clamped <= CAMERA_KEYFRAMES[0].t) {
    return CAMERA_KEYFRAMES[0];
  }
  const last = CAMERA_KEYFRAMES[CAMERA_KEYFRAMES.length - 1];
  if (clamped >= last.t) return last;

  let i = 0;
  for (; i < CAMERA_KEYFRAMES.length - 1; i += 1) {
    if (clamped >= CAMERA_KEYFRAMES[i].t && clamped <= CAMERA_KEYFRAMES[i + 1].t) break;
  }

  const k0 = CAMERA_KEYFRAMES[Math.max(0, i - 1)];
  const k1 = CAMERA_KEYFRAMES[i];
  const k2 = CAMERA_KEYFRAMES[i + 1];
  const k3 = CAMERA_KEYFRAMES[Math.min(CAMERA_KEYFRAMES.length - 1, i + 2)];

  const rawU = (clamped - k1.t) / Math.max(1e-6, k2.t - k1.t);
  // Slight ease inside each segment to avoid abrupt speed snaps on key holds
  const u = rawU;

  const catmull = (a, b, c, d, s) => {
    const s2 = s * s;
    const s3 = s2 * s;
    return 0.5 * (
      2 * b +
      (-a + c) * s +
      (2 * a - 5 * b + 4 * c - d) * s2 +
      (-a + 3 * b - 3 * c + d) * s3
    );
  };

  // For segments that hold exact end pose, use smooth lerp so Catmull-Rom never overshoots Screenshot #1
  const isHoldOrLock = k2.t >= 29.7;
  if (isHoldOrLock) {
    const e = smoothstep(0, 1, rawU);
    return {
      pos: k1.pos.map((v, idx) => THREE.MathUtils.lerp(v, k2.pos[idx], e)),
      target: k1.target.map((v, idx) => THREE.MathUtils.lerp(v, k2.target[idx], e)),
      fov: THREE.MathUtils.lerp(k1.fov, k2.fov, e),
    };
  }

  return {
    pos: [0, 1, 2].map((idx) => catmull(k0.pos[idx], k1.pos[idx], k2.pos[idx], k3.pos[idx], u)),
    target: [0, 1, 2].map((idx) => catmull(k0.target[idx], k1.target[idx], k2.target[idx], k3.target[idx], u)),
    fov: THREE.MathUtils.lerp(k1.fov, k2.fov, smoothstep(0, 1, rawU)),
  };
}

function computeUiState(t) {
  // Mode
  let mode = "orbit";
  if (t >= 13.0 && t < 27.5) mode = "customization";
  else if (t >= 27.5 && t < 29.8) mode = "orbit360";
  else mode = "orbit";

  // Top view flag (triggers ceiling auto-hide + top-view hint + cyan footprint!)
  const topView = t >= 7.75 && t < 12.45;

  // Features menu expanded
  const featuresOpen = (t >= 4.2 && t < 27.5);

  // Active drawer panel
  let activePanel = null;
  if (t >= 7.85 && t < 12.45) activePanel = "furniture";
  else if (t >= 16.25 && t < 20.4) activePanel = "walls";
  else if (t >= 20.45 && t < 24.05) activePanel = "flooring";
  else if (t >= 24.15 && t < 27.4) activePanel = "lighting";

  // Ceiling visibility (hidden in Act 2 reveal & Act 3 Top View; restored for interior walkthrough & end frame!)
  const ceilingVisible = t < 4.7 || t >= 12.55;

  // Wall color
  const wall = getActiveStep(WALL_SEQUENCE, t);
  const floor = getActiveStep(FLOOR_SEQUENCE, t);
  const light = getActiveStep(LIGHTING_SEQUENCE, t);

  // Furniture staged smoothly (also scale-pop gently over 0.35s when first placed!)
  const furniture = STAGED_FURNITURE
    .filter((item) => t >= item.at && t < 29.8)
    .map((item) => {
      const age = t - item.at;
      const pop = age < 0.35 ? 0.2 + 0.8 * smoothstep(0, 0.35, age) : 1;
      const rise = age < 0.35 ? (1 - smoothstep(0, 0.35, age)) * 0.22 : 0;
      const { at: _at, ...rest } = item;
      return {
        ...rest,
        position: [rest.position[0], rest.position[1] + rise, rest.position[2]],
        scale: [rest.scale[0] * pop, rest.scale[1] * pop, rest.scale[2] * pop],
      };
    });

  // Keep Oak Dining Set selected during Top View (matches Screenshot #3!)
  const selectedFurnitureId = t >= 8.3 && t < 12.45 ? "tour_dining" : null;

  // Live swatch chip for caption card during customization acts
  let chip = null;
  if (t >= 16.35 && t < 20.2 && wall.hex) {
    chip = { label: wall.name, color: wall.hex };
  } else if (t >= 20.6 && t < 23.95 && floor.id !== "default") {
    const swatches = {
      "calacatta-gold": "#ebe5d8",
      "warm-oak": "#bc8952",
      terrazzo: "#d8d1c5",
      "walnut-herringbone": "#5b3d30",
    };
    chip = { label: floor.name, color: swatches[floor.id] || "#d8d1c5" };
  } else if (t >= 24.3 && t < 27.35) {
    const lightSwatches = {
      morning: "#ffd9a8",
      afternoon: "#d8ecff",
      evening: "#ffa366",
    };
    chip = { label: light.label, color: lightSwatches[light.id] || "#ffffff" };
  }

  // Active caption card with smooth fade-in / fade-out
  let caption = null;
  for (const c of CAPTIONS) {
    if (t >= c.from && t <= c.to) {
      const fadeIn = smoothstep(c.from, c.from + 0.4, t);
      const fadeOut = 1 - smoothstep(c.to - 0.4, c.to, t);
      caption = { ...c, opacity: Math.min(fadeIn, fadeOut), chip };
      break;
    }
  }

  // Gentle transition kiss at reset moment (29.8s)
  const resetFlash = t >= 29.45 && t <= 30.25
    ? Math.sin(((t - 29.45) / 0.8) * Math.PI) * 0.24
    : 0;

  // Opening / final veil
  const openVeil = t < 0.45 ? 1 - smoothstep(0, 0.45, t) : 0;

  return {
    mode,
    topView,
    featuresOpen,
    activePanel,
    ceilingVisible,
    wall,
    floor,
    light,
    furniture,
    selectedFurnitureId,
    caption,
    resetFlash,
    openVeil,
  };
}

export function TourCaptureOverlay({ state }) {
  if (!state) return null;
  const { caption, resetFlash, openVeil } = state;

  return (
    <div className="tour-capture-overlay" aria-hidden="true">
      {/* Subtle warm vignette for cinematic polish */}
      <div className="tour-capture-vignette" style={{ opacity: caption ? 0.55 : 0 }} />

      {/* Opening soft veil & transition kiss */}
      {openVeil > 0.005 && (
        <div className="tour-capture-veil" style={{ opacity: openVeil }} />
      )}
      {resetFlash > 0.005 && (
        <div className="tour-capture-flash" style={{ opacity: resetFlash }} />
      )}

      {/* Editorial caption card */}
      {caption && caption.opacity > 0.01 && (
        <div
          className={`tour-caption-card is-${caption.position}`}
          style={{
            opacity: caption.opacity,
            transform: caption.position === "hero-bottom"
              ? `translate(-50%, ${(1 - caption.opacity) * 14}px)`
              : `translateY(${(1 - caption.opacity) * 14}px)`,
          }}
        >
          <div className="tour-caption-eyebrow">
            <span className="tour-caption-dot" />
            <span>{caption.eyebrow}</span>
            {caption.chip && (
              <span className="tour-caption-chip">
                <i style={{ background: caption.chip.color }} />
                {caption.chip.label}
              </span>
            )}
          </div>
          <div className="tour-caption-title">{caption.title}</div>
          <div className="tour-caption-subtitle">{caption.subtitle}</div>
        </div>
      )}
    </div>
  );
}

export default function TourCaptureDirector({ setFeaturesOpen, setTopView, onOverlayUpdate }) {
  const { camera, gl, scene } = useThree();
  const ctx = useCustomization();
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  const lastWallKey = useRef("");
  const lastFloorId = useRef("");
  const lastLightId = useRef("");
  const lastMode = useRef("");
  const lastTopView = useRef(null);
  const lastFeaturesOpen = useRef(null);
  const lastPanel = useRef(undefined);
  const lastCeiling = useRef(null);
  const lastSelectedFurn = useRef(undefined);
  const lastFurnSig = useRef("");

  useEffect(() => {
    const api = {
      duration: TOUR_DURATION,
      fps: TOUR_FPS,
      ready: false,
      applyTime(t) {
        const state = computeUiState(t);
        const c = ctxRef.current;
        let changed = false;

        if (lastMode.current !== state.mode) {
          c.setMode(state.mode);
          lastMode.current = state.mode;
          changed = true;
        }
        if (lastTopView.current !== state.topView) {
          setTopView(state.topView);
          lastTopView.current = state.topView;
          changed = true;
        }
        if (lastFeaturesOpen.current !== state.featuresOpen) {
          setFeaturesOpen(state.featuresOpen);
          lastFeaturesOpen.current = state.featuresOpen;
          changed = true;
        }
        if (lastPanel.current !== state.activePanel) {
          c.setActivePanel(state.activePanel);
          lastPanel.current = state.activePanel;
          changed = true;
        }
        if (lastCeiling.current !== state.ceilingVisible) {
          c.setCeilingVisible(state.ceilingVisible);
          lastCeiling.current = state.ceilingVisible;
          changed = true;
        }

        const wallKey = state.wall.hex || "default";
        if (lastWallKey.current !== wallKey) {
          changed = true;
          if (state.wall.hex) {
            c.applyColorToAllWalls({
              name: state.wall.name,
              hex: state.wall.hex,
              roughness: state.wall.roughness,
              metalness: state.wall.metalness,
            });
          } else {
            c.setWallColor("all", null);
            if (typeof c.resetCustomization === "function" && t >= 29.75) {
              c.resetCustomization();
              lastFloorId.current = "default";
              lastLightId.current = "afternoon";
              lastPanel.current = null;
              lastCeiling.current = true;
              lastSelectedFurn.current = null;
              lastFeaturesOpen.current = false;
              lastTopView.current = false;
              lastMode.current = "orbit";
              setFeaturesOpen(false);
              setTopView(false);
              c.setMode("orbit");
            }
          }
          lastWallKey.current = wallKey;
        }

        if (lastFloorId.current !== state.floor.id) {
          c.setFloorFinish(state.floor.id);
          lastFloorId.current = state.floor.id;
          changed = true;
        }
        if (lastLightId.current !== state.light.id) {
          c.setLightingPreset(state.light.id);
          if (state.light.sun) c.updateAdvancedLighting(state.light.sun);
          lastLightId.current = state.light.id;
          changed = true;
        }

        const furnSig = state.furniture
          .map((item) => `${item.id}:${item.scale[0].toFixed(3)}:${item.position[1].toFixed(3)}`)
          .join("|");
        if (lastFurnSig.current !== furnSig) {
          c.setFurnitureItems(state.furniture);
          lastFurnSig.current = furnSig;
          changed = true;
        }
        if (lastSelectedFurn.current !== state.selectedFurnitureId) {
          c.selectFurniture(state.selectedFurnitureId);
          lastSelectedFurn.current = state.selectedFurnitureId;
          changed = true;
        }

        // Apply deterministic camera pose
        const cam = sampleCamera(t);
        camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
        camera.lookAt(cam.target[0], cam.target[1], cam.target[2]);
        if ("fov" in camera && Math.abs(camera.fov - cam.fov) > 1e-4) {
          camera.fov = cam.fov;
          camera.updateProjectionMatrix();
        }
        camera.updateMatrixWorld(true);

        onOverlayUpdate?.(state);
        return changed;
      },
      renderFrame() {
        gl.render(scene, camera);
      },
      async seek(t) {
        const stateChanged = api.applyTime(t);
        if (stateChanged) {
          await new Promise((r) => setTimeout(r, 18));
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        } else {
          await new Promise((r) => requestAnimationFrame(r));
        }
        // Re-enforce camera right before final render so nothing overrides it
        const cam = sampleCamera(t);
        camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
        camera.lookAt(cam.target[0], cam.target[1], cam.target[2]);
        if ("fov" in camera) {
          camera.fov = cam.fov;
          camera.updateProjectionMatrix();
        }
        camera.updateMatrixWorld(true);
        gl.render(scene, camera);
        return true;
      },
    };

    window.__TOUR_CAPTURE__ = api;
    // Kick initial frame
    api.seek(0).then(() => {
      api.ready = true;
    });

    return () => {
      delete window.__TOUR_CAPTURE__;
    };
  }, [camera, gl, scene, setFeaturesOpen, setTopView, onOverlayUpdate]);

  return null;
}
