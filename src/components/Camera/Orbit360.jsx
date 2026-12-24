import React, { useRef, useState, useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

/**
 * Orbit360 Component
 * 360° automated orbit mode around the house center.
 * Auto-rotation runs until interaction, then hands the current camera pose
 * to Orbit Overview so the user's view does not jump.
 */
export default function Orbit360({ onInteraction, suspended = false }) {
  const controlsRef = useRef(null);
  const { camera } = useThree();
  const [autoRotate, setAutoRotate] = useState(true);

  useEffect(() => {
    // Position camera for a cinematic exterior overview of the house
    camera.position.set(15, 9, 15);
    camera.lookAt(0, 1.6, 0);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 1.6, 0);
      controlsRef.current.update();
    }
  }, [camera]);

  const handleStart = () => {
    // The first interaction stops rotation and preserves the view at the
    // moment input began while handing control back to Orbit Overview.
    if (autoRotate) {
      setAutoRotate(false);
      if (onInteraction) {
        onInteraction({
          position: camera.position.toArray(),
          target: controlsRef.current?.target.toArray() || [0, 1.6, 0],
          fov: camera.fov,
        });
      }
    }
  };

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!suspended}
      autoRotate={autoRotate && !suspended}
      autoRotateSpeed={1.4}
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      enableZoom={true}
      minDistance={4}
      maxDistance={25}
      maxPolarAngle={Math.PI / 2 - 0.05}
      minPolarAngle={0.2}
      target={[0, 1.6, 0]}
      onStart={handleStart}
    />
  );
}
