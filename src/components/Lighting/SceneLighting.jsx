import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { ContactShadows, Environment, Sky } from "@react-three/drei";
import { useCustomization } from "../../state/customization";

const SKY_PRESETS = {
  morning: {
    background: "#f5dfc8",
    horizon: "#ead4c0",
    grass: "#78935b",
    courtyard: "#b9b0a1",
    turbidity: 8,
    rayleigh: 2.4,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.82,
  },
  afternoon: {
    background: "#d7e7f5",
    horizon: "#c7d7e2",
    grass: "#63894d",
    courtyard: "#aaa99e",
    turbidity: 4,
    rayleigh: 1.8,
    mieCoefficient: 0.004,
    mieDirectionalG: 0.78,
  },
  evening: {
    background: "#eab99e",
    horizon: "#dba98f",
    grass: "#6d7950",
    courtyard: "#a39a8e",
    turbidity: 10,
    rayleigh: 2.8,
    mieCoefficient: 0.009,
    mieDirectionalG: 0.86,
  },
};

function finiteNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function createGrassTexture() {
  if (typeof document === "undefined") return null;

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return null;

  let seed = 9317;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  context.fillStyle = "#c3d2ab";
  context.fillRect(0, 0, size, size);

  for (let i = 0; i < 14000; i += 1) {
    const shade = Math.round(174 + random() * 75);
    const green = Math.min(255, shade + Math.round(random() * 14));
    context.fillStyle = `rgba(${shade}, ${green}, ${Math.round(shade * 0.83)}, ${0.12 + random() * 0.25})`;
    const x = random() * size;
    const y = random() * size;
    context.fillRect(x, y, 1 + random() * 2, 1 + random() * 2);
  }

  for (let i = 0; i < 1800; i += 1) {
    const light = random() > 0.5;
    context.strokeStyle = light ? "rgba(248, 246, 213, 0.22)" : "rgba(93, 127, 65, 0.2)";
    context.lineWidth = 0.5 + random();
    const x = random() * size;
    const y = random() * size;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + (random() - 0.5) * 3, y - 2 - random() * 4);
    context.stroke();
  }

  for (let i = 0; i < 900; i += 1) {
    const light = random() > 0.58;
    context.fillStyle = light ? "rgba(246, 241, 197, 0.28)" : "rgba(71, 112, 55, 0.2)";
    const radius = 2 + random() * 6;
    context.beginPath();
    context.ellipse(random() * size, random() * size, radius * 1.7, radius, random(), 0, Math.PI * 2);
    context.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(36, 36);
  texture.anisotropy = 8;
  return texture;
}

export default function SceneLighting() {
  const { currentLighting, lightingPreset, advancedLighting = {} } = useCustomization();

  const preset = SKY_PRESETS[lightingPreset] || SKY_PRESETS.afternoon;
  const grassTexture = useMemo(() => createGrassTexture(), []);
  const sunIntensity = Math.max(
    0,
    finiteNumber(advancedLighting.sunIntensity ?? currentLighting.sunIntensity, 2.8)
  );
  const ambientIntensity = Math.max(
    0,
    finiteNumber(advancedLighting.ambientIntensity ?? currentLighting.ambientIntensity, 1.0)
  );

  const sunPosition = useMemo(() => {
    const azimuthValue = advancedLighting.sunAzimuth;
    const elevationValue = advancedLighting.sunElevation;

    if (azimuthValue === undefined || elevationValue === undefined) {
      return currentLighting.sunPosition || [5, 10, 5];
    }

    const azimuth = THREE.MathUtils.degToRad(finiteNumber(azimuthValue, 45));
    const elevation = THREE.MathUtils.degToRad(
      THREE.MathUtils.clamp(finiteNumber(elevationValue, 45), 10, 85)
    );
    const radius = 17;
    const horizontalRadius = radius * Math.cos(elevation);

    return [
      horizontalRadius * Math.sin(azimuth),
      radius * Math.sin(elevation),
      horizontalRadius * Math.cos(azimuth),
    ];
  }, [advancedLighting.sunAzimuth, advancedLighting.sunElevation, currentLighting.sunPosition]);

  const sunColor = useMemo(() => {
    const baseColor = new THREE.Color(advancedLighting.sunColor ?? currentLighting.sunColor ?? "#ffffff");
    const elevation = THREE.MathUtils.clamp(
      finiteNumber(advancedLighting.sunElevation ?? currentLighting.sunElevation, 45),
      10,
      85
    );
    const lowSunWarmth = THREE.MathUtils.clamp((25 - elevation) / 15, 0, 1) * 0.34;
    return baseColor.lerp(new THREE.Color("#ffad70"), lowSunWarmth);
  }, [advancedLighting.sunColor, advancedLighting.sunElevation, currentLighting.sunColor, currentLighting.sunElevation]);

  const backgroundColor = useMemo(() => new THREE.Color(preset.background), [preset.background]);
  const fogColor = useMemo(() => new THREE.Color(preset.horizon), [preset.horizon]);

  useEffect(() => () => grassTexture?.dispose(), [grassTexture]);

  return (
    <>
      <color attach="background" args={[backgroundColor]} />
      <fog attach="fog" args={[fogColor, 38, 120]} />

      <Sky
        sunPosition={sunPosition}
        turbidity={preset.turbidity}
        rayleigh={preset.rayleigh}
        mieCoefficient={preset.mieCoefficient}
        mieDirectionalG={preset.mieDirectionalG}
      />

      <ambientLight intensity={ambientIntensity * 0.45} color={preset.horizon} />
      <hemisphereLight
        intensity={ambientIntensity * 0.55}
        color={preset.background}
        groundColor={preset.ground}
      />

      <directionalLight
        position={sunPosition}
        intensity={sunIntensity}
        color={sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.1}
        shadow-camera-far={55}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.00008}
        shadow-normalBias={0.025}
      />

      <directionalLight
        position={[-sunPosition[0] * 0.5, 4, -sunPosition[2] * 0.5]}
        intensity={ambientIntensity * 0.16}
        color={preset.background}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow>
        <planeGeometry args={[180, 180]} />
        <meshStandardMaterial map={grassTexture} color={preset.grass} roughness={1} metalness={0} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.045, 0]} receiveShadow>
        <planeGeometry args={[20, 16]} />
        <meshStandardMaterial color={preset.courtyard} roughness={0.92} metalness={0} />
      </mesh>

      <ContactShadows
        position={[0, -0.037, 0]}
        scale={16}
        opacity={0.24}
        blur={2.5}
        far={3.5}
        resolution={512}
        color="#34302c"
      />

      <Environment preset={currentLighting.environmentPreset || "city"} environmentIntensity={0.35} />
    </>
  );
}
