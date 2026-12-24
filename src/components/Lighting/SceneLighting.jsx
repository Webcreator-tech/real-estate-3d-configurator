import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Environment, Sky } from "@react-three/drei";
import { useCustomization } from "../../state/customization";

const SKY_PRESETS = {
  morning: {
    background: "#f5dfc8",
    horizon: "#ead4c0",
    grass: "#78935b",
    courtyard: "#716b61",
    turbidity: 8,
    rayleigh: 2.4,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.82,
  },
  afternoon: {
    background: "#d7e7f5",
    horizon: "#c7d7e2",
    grass: "#63894d",
    courtyard: "#73756d",
    turbidity: 4,
    rayleigh: 1.8,
    mieCoefficient: 0.004,
    mieDirectionalG: 0.78,
  },
  evening: {
    background: "#eab99e",
    horizon: "#dba98f",
    grass: "#6d7950",
    courtyard: "#76675f",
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

function createPaverTexture() {
  if (typeof document === "undefined") return null;

  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return null;

  context.fillStyle = "#827f77";
  context.fillRect(0, 0, size, size);
  let seed = 51971;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const cell = size / 6;
  const shades = ["#969188", "#8d8980", "#858178", "#99948a", "#817d75"];
  for (let row = 0; row < 6; row += 1) {
    for (let column = 0; column < 6; column += 1) {
      const offset = row % 2 ? -cell / 2 : 0;
      const x = column * cell + offset + 2;
      const y = row * cell + 2;
      context.fillStyle = shades[Math.floor(random() * shades.length)];
      context.fillRect(x, y, cell - 4, cell - 4);
      context.fillStyle = "rgba(255, 255, 255, 0.035)";
      context.fillRect(x + 2, y + 2, cell - 8, 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = 4;
  return texture;
}

function createPathGeometry(curve, width, segments = 120) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const left = point.clone().addScaledVector(side, width / 2);
    const right = point.clone().addScaledVector(side, -width / 2);
    positions.push(left.x, point.y, left.z, right.x, point.y, right.z);
    uvs.push(0, t * 4, 1, t * 4);
    if (i < segments) {
      const start = i * 2;
      indices.push(start, start + 2, start + 1, start + 1, start + 2, start + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function InstancedLandscaping({ geometry, material, placements, castShadow = false }) {
  const meshRef = useRef(null);
  useLayoutEffect(() => {
    if (!meshRef.current) return;
    const transform = new THREE.Object3D();
    placements.forEach(({ position, scale = [1, 1, 1], rotation = [0, 0, 0] }, index) => {
      transform.position.set(...position);
      transform.scale.set(...scale);
      transform.rotation.set(...rotation);
      transform.updateMatrix();
      meshRef.current.setMatrixAt(index, transform.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, placements.length]}
      castShadow={castShadow}
      receiveShadow
      frustumCulled={false}
    />
  );
}

export default function SceneLighting() {
  const { currentLighting, lightingPreset, advancedLighting = {} } = useCustomization();

  const preset = SKY_PRESETS[lightingPreset] || SKY_PRESETS.afternoon;
  const grassTexture = useMemo(() => createGrassTexture(), []);
  const perimeterGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-4.95, -6.55);
    shape.lineTo(4.95, -6.55);
    shape.lineTo(4.95, 6.55);
    shape.lineTo(-4.95, 6.55);
    shape.closePath();

    const houseOpening = new THREE.Path();
    houseOpening.moveTo(-4.45, -6.08);
    houseOpening.lineTo(-4.45, 6.08);
    houseOpening.lineTo(4.45, 6.08);
    houseOpening.lineTo(4.45, -6.08);
    houseOpening.closePath();
    shape.holes.push(houseOpening);

    return new THREE.ShapeGeometry(shape);
  }, []);
  const paverTexture = useMemo(() => createPaverTexture(), []);
  const drivewayCurve = useMemo(
    () => new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.112, 9.35),
      new THREE.Vector3(0.1, -0.112, 11.7),
      new THREE.Vector3(1.25, -0.112, 14.1),
      new THREE.Vector3(3.4, -0.112, 16.1),
      new THREE.Vector3(5.5, -0.112, 18.9),
    ]),
    []
  );
  const drivewayGeometry = useMemo(() => createPathGeometry(drivewayCurve, 3.2), [drivewayCurve]);
  const treePlacements = useMemo(() => [
    [-9, -9], [-9, 0], [-9, 9], [-9, 18],
    [9, -9], [9, 0], [9, 9], [9, 18],
    [-4.5, -11], [4.5, -11],
  ].map(([x, z], index) => ({
    trunk: { position: [x, 1.03, z], scale: [0.22, 2.3 + (index % 3) * 0.24, 0.22] },
    crowns: [-0.55, 0, 0.55].map((offset, crownIndex) => ({
      position: [x + offset, 2.65 + (crownIndex === 1 ? 0.45 : 0), z + (crownIndex - 1) * 0.38],
      scale: [1.15 + (index % 2) * 0.18, 1.45 + (crownIndex === 1 ? 0.1 : 0), 1.12 + (index % 3) * 0.12],
    })),
  })), []);
  const planterPlacements = useMemo(() => [
    [-6.1, -4], [-6.1, -1], [-6.1, 2], [-6.1, 5],
    [6.1, -4], [6.1, -1], [6.1, 2], [6.1, 5],
    [-5.4, 7.3], [5.4, 7.3],
  ].map(([x, z]) => ({ position: [x, 0.1, z], scale: [1.7, 0.38, 0.8] })), []);
  const hedgePlacements = useMemo(() => planterPlacements.map(({ position: [x, , z] }, index) => ({
    position: [x, 0.62 + (index % 3) * 0.025, z],
    scale: [1.38, 0.58 + (index % 2) * 0.12, 0.54],
  })), [planterPlacements]);
  const treeTrunks = useMemo(() => treePlacements.map(({ trunk }) => trunk), [treePlacements]);
  const treeCrowns = useMemo(() => treePlacements.flatMap(({ crowns }) => crowns), [treePlacements]);
  const bollardPlacements = useMemo(() => {
    const placements = [];
    [0.16, 0.35, 0.55, 0.75, 0.94].forEach((t) => {
      const point = drivewayCurve.getPointAt(t);
      const tangent = drivewayCurve.getTangentAt(t).normalize();
      const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      [-1.95, 1.95].forEach((offset) => placements.push({
        position: [point.x + side.x * offset, 0.2, point.z + side.z * offset],
      }));
    });
    return placements;
  }, [drivewayCurve]);
  const neighborhoodHomes = useMemo(() => [
    [-14, -23], [-7, -27], [2, -28], [11, -25], [19, -18],
    [-17, 19], [-11, 26], [0, 29], [12, 25], [20, 17],
  ].map(([x, z], index) => ({
    position: [x, -0.12 + (1.1 + (index % 3) * 0.15) / 2, z],
    scale: [2.4 + (index % 2) * 0.5, 1.1 + (index % 3) * 0.15, 1.8 + (index % 2) * 0.4],
  })), []);
  const roofPlacements = useMemo(() => neighborhoodHomes.map(({ position: [x, , z], scale: [width, height, depth] }) => ({
    position: [x, -0.12 + height + 0.62, z],
    scale: [width * 0.67, 1.3, depth * 0.72],
  })), [neighborhoodHomes]);
  const lampPlacements = useMemo(() => bollardPlacements.map(({ position: [x, y, z] }) => ({
    position: [x, y + 0.36, z],
  })), [bollardPlacements]);
  const landscapeAssets = useMemo(() => {
    const materials = {
      planter: new THREE.MeshStandardMaterial({ color: "#77736a", roughness: 0.92 }),
      hedge: new THREE.MeshStandardMaterial({ color: "#42563b", roughness: 1 }),
      trunk: new THREE.MeshStandardMaterial({ color: "#594537", roughness: 1 }),
      canopy: new THREE.MeshStandardMaterial({ color: "#46613e", roughness: 1 }),
      bollard: new THREE.MeshStandardMaterial({ color: "#353b39", metalness: 0.65, roughness: 0.32 }),
      lamp: new THREE.MeshStandardMaterial({ color: "#f3c77e", emissive: "#e9a94f", emissiveIntensity: 0.55, roughness: 0.35 }),
      home: new THREE.MeshStandardMaterial({ color: "#77796f", roughness: 1 }),
      roof: new THREE.MeshStandardMaterial({ color: "#565a54", roughness: 1 }),
    };
    return {
      materials,
      planterGeometry: new THREE.BoxGeometry(1, 1, 1),
      hedgeGeometry: new THREE.SphereGeometry(1, 7, 5),
      trunkGeometry: new THREE.CylinderGeometry(0.7, 1, 1, 7),
      canopyGeometry: new THREE.SphereGeometry(1, 7, 5),
      bollardGeometry: new THREE.CylinderGeometry(0.095, 0.13, 0.62, 8),
      lampGeometry: new THREE.SphereGeometry(0.12, 8, 6),
      homeGeometry: new THREE.BoxGeometry(1, 1, 1),
      roofGeometry: new THREE.ConeGeometry(1, 1, 4),
    };
  }, []);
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
  const pendingDisposal = useRef(null);

  useEffect(() => {
    if (pendingDisposal.current !== null) {
      clearTimeout(pendingDisposal.current);
      pendingDisposal.current = null;
    }
    return () => {
      pendingDisposal.current = setTimeout(() => {
        grassTexture?.dispose();
        paverTexture?.dispose();
        perimeterGeometry.dispose();
        drivewayGeometry.dispose();
        Object.values(landscapeAssets.materials).forEach((material) => material.dispose());
        Object.entries(landscapeAssets).forEach(([key, value]) => {
          if (key !== "materials") value.dispose();
        });
        pendingDisposal.current = null;
      }, 0);
    };
  }, [grassTexture, paverTexture, perimeterGeometry, drivewayGeometry, landscapeAssets]);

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

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} receiveShadow>
        <planeGeometry args={[180, 180]} />
        <meshStandardMaterial map={grassTexture} color={preset.grass} roughness={1} metalness={0} />
      </mesh>

      <mesh
        geometry={perimeterGeometry}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.097, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#858178" roughness={0.94} metalness={0} />
      </mesh>

      {/* Raised front entry terrace and two broad, shallow stone steps. */}
      <mesh position={[0, -0.105, 7.325]} castShadow receiveShadow>
        <boxGeometry args={[6.2, 0.12, 2.45]} />
        <meshStandardMaterial map={paverTexture} color="#ffffff" roughness={0.92} metalness={0} />
      </mesh>
      <mesh position={[0, -0.11, 8.5]} castShadow receiveShadow>
        <boxGeometry args={[3.7, 0.08, 0.42]} />
        <meshStandardMaterial map={paverTexture} color="#ffffff" roughness={0.92} metalness={0} />
      </mesh>
      <mesh position={[0, -0.14, 8.92]} castShadow receiveShadow>
        <boxGeometry args={[3.7, 0.08, 0.42]} />
        <meshStandardMaterial map={paverTexture} color="#ffffff" roughness={0.92} metalness={0} />
      </mesh>

      {/* Wide, gently curving paver approach, sharing one cached procedural texture. */}
      <mesh geometry={drivewayGeometry} receiveShadow>
        <meshStandardMaterial map={paverTexture} color="#ffffff" roughness={0.92} metalness={0} side={THREE.DoubleSide} />
      </mesh>

      {/* Reused low planters, clipped hedges, and layered low-poly trees. */}
      <InstancedLandscaping
        geometry={landscapeAssets.planterGeometry}
        material={landscapeAssets.materials.planter}
        placements={planterPlacements}
      />
      <InstancedLandscaping
        geometry={landscapeAssets.hedgeGeometry}
        material={landscapeAssets.materials.hedge}
        placements={hedgePlacements}
        castShadow
      />
      <InstancedLandscaping
        geometry={landscapeAssets.trunkGeometry}
        material={landscapeAssets.materials.trunk}
        placements={treeTrunks}
        castShadow
      />
      <InstancedLandscaping
        geometry={landscapeAssets.canopyGeometry}
        material={landscapeAssets.materials.canopy}
        placements={treeCrowns}
        castShadow
      />

      {/* Low warm bollards sit outside the clear walking lane. */}
      <InstancedLandscaping
        geometry={landscapeAssets.bollardGeometry}
        material={landscapeAssets.materials.bollard}
        placements={bollardPlacements}
      />
      <InstancedLandscaping
        geometry={landscapeAssets.lampGeometry}
        material={landscapeAssets.materials.lamp}
        placements={lampPlacements}
      />

      {/* Small, distant neighborhood masses add a soft horizon without crowding the plot. */}
      <InstancedLandscaping
        geometry={landscapeAssets.homeGeometry}
        material={landscapeAssets.materials.home}
        placements={neighborhoodHomes}
      />
      <InstancedLandscaping
        geometry={landscapeAssets.roofGeometry}
        material={landscapeAssets.materials.roof}
        placements={roofPlacements}
      />

      <Environment preset={typeof window !== "undefined" && new URLSearchParams(window.location.search).get("capture") === "1" ? "city" : (currentLighting.environmentPreset || "city")} environmentIntensity={0.35} />
    </>
  );
}
