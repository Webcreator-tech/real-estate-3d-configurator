import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { useCustomization } from "../../state/customization";
import DesktopWalkthrough from "../Walkthrough/DesktopWalkthrough";
import Orbit360 from "./Orbit360";
import DesktopTopView from "./DesktopTopView";
import { BOOKMARK_EVENT, CAMERA_BOOKMARKS } from "./cameraBookmarks";

function DesktopOrbitOverview({ initialPose, suspended }) {
  const { camera, gl } = useThree();
  const controlsRef = useRef(null);
  const flyToRef = useRef(null);
  const initialPoseRef = useRef(initialPose);

  useLayoutEffect(() => {
    const pose = initialPoseRef.current;
    camera.position.set(...(pose?.position || [10, 8, 10]));
    if ("fov" in camera) {
      camera.fov = pose?.fov || 45;
      camera.updateProjectionMatrix();
    }
    if (controlsRef.current) {
      controlsRef.current.target.set(...(pose?.target || [0, 1.6, 0]));
      controlsRef.current.update();
    }
  }, [camera]);

  useEffect(() => {
    const canvas = gl.domElement;
    const cancelFlyTo = () => {
      flyToRef.current = null;
    };
    const onKeyDown = (event) => {
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(event.key.toLowerCase())) {
        cancelFlyTo();
      }
    };
    const startFlyTo = (event) => {
      const preset = CAMERA_BOOKMARKS.find(({ id }) => id === event.detail?.id);
      const controls = controlsRef.current;
      if (!preset || !controls) return;

      flyToRef.current = {
        startedAt: performance.now(),
        duration: 1000,
        startPosition: camera.position.clone(),
        startTarget: controls.target.clone(),
        startFov: camera.fov,
        endPosition: new THREE.Vector3(...preset.position),
        endTarget: new THREE.Vector3(...preset.target),
        endFov: preset.fov,
      };
    };

    window.addEventListener(BOOKMARK_EVENT, startFlyTo);
    window.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("pointerdown", cancelFlyTo);
    canvas.addEventListener("touchstart", cancelFlyTo, { passive: true });
    canvas.addEventListener("wheel", cancelFlyTo, { passive: true });
    return () => {
      window.removeEventListener(BOOKMARK_EVENT, startFlyTo);
      window.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("pointerdown", cancelFlyTo);
      canvas.removeEventListener("touchstart", cancelFlyTo);
      canvas.removeEventListener("wheel", cancelFlyTo);
      flyToRef.current = null;
    };
  }, [camera, gl]);

  useFrame(() => {
    if (suspended) {
      flyToRef.current = null;
      return;
    }
    const flight = flyToRef.current;
    const controls = controlsRef.current;
    if (!flight || !controls) return;

    const progress = Math.min(1, (performance.now() - flight.startedAt) / flight.duration);
    const eased = progress * progress * (3 - 2 * progress);
    camera.position.copy(flight.startPosition).lerp(flight.endPosition, eased);
    controls.target.copy(flight.startTarget).lerp(flight.endTarget, eased);
    if ("fov" in camera) {
      camera.fov = THREE.MathUtils.lerp(flight.startFov, flight.endFov, eased);
      camera.updateProjectionMatrix();
    }
    controls.update();

    if (progress >= 1) {
      camera.position.copy(flight.endPosition);
      controls.target.copy(flight.endTarget);
      if ("fov" in camera) camera.fov = flight.endFov;
      controls.update();
      flyToRef.current = null;
    }
  });

  const handleControlsStart = () => {
    flyToRef.current = null;
  };

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!suspended}
      enableDamping
      dampingFactor={0.08}
      enablePan
      enableZoom
      target={[0, 1.6, 0]}
      maxPolarAngle={Math.PI / 2 - 0.02}
      minDistance={3}
      maxDistance={30}
      onStart={handleControlsStart}
    />
  );
}

export default function DesktopCamera({ topView = false }) {
  const { mode, setMode } = useCustomization();
  const [handoffPose, setHandoffPose] = useState(null);
  const previousMode = useRef(mode);

  useEffect(() => {
    if (previousMode.current === "orbit360" && mode !== "orbit360") {
      // The orbit component has already applied the captured pose in its
      // layout effect if this was an interaction handoff.
      setHandoffPose(null);
    }
    previousMode.current = mode;
  }, [mode]);

  const handleOrbitInteraction = (pose) => {
    setHandoffPose(pose);
    setMode("orbit");
  };

  return (
    <>
      {mode === "walkthrough" || mode === "customization" ? (
        <DesktopWalkthrough suspended={topView} />
      ) : mode === "orbit360" ? (
        <Orbit360 suspended={topView} onInteraction={handleOrbitInteraction} />
      ) : (
        <DesktopOrbitOverview initialPose={handoffPose} suspended={topView} />
      )}
      {topView && <DesktopTopView />}
    </>
  );
}
