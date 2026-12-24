import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Environment, Sky } from "@react-three/drei";
import { useCustomization } from "../../state/customization";

const SKY_PRESETS = {
  morning: {
    background: "#f5dfc8",
    horizon: "#ead4c0",
    grass: "#7f9660",
    courtyard: "#d5cbb8",
    turbidity: 8,
    rayleigh: 2.4,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.82,
  },
  afternoon: {
    background: "#dbe8f2",
    horizon: "#d5dfd3",
    grass: "#7a9459",
    courtyard: "#d8ceb9",
    turbidity: 4,
    rayleigh: 1.8,
    mieCoefficient: 0.004,
    mieDirectionalG: 0.78,
  },
  evening: {
    background: "#eab99e",
    horizon: "#dba98f",
    grass: "#6e7e4e",
    courtyard: "#cbbba3",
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

function createRng(seedValue) {
  let seed = seedValue >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeCanvasTexture(canvas, repeatX = 1, repeatY = 1, anisotropy = 8) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = anisotropy;
  return texture;
}

// Natural sunlit meadow lawn with organic variation and subtle blade detail.
function createGrassTexture() {
  if (typeof document === "undefined") return null;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const rand = createRng(9317);
  ctx.fillStyle = "#91a86c";
  ctx.fillRect(0, 0, size, size);

  // Soft broad meadow tonal patches.
  for (let i = 0; i < 420; i += 1) {
    const light = rand() > 0.45;
    ctx.fillStyle = light
      ? `rgba(176, 194, 128, ${0.08 + rand() * 0.14})`
      : `rgba(82, 108, 56, ${0.08 + rand() * 0.15})`;
    const rx = 10 + rand() * 34;
    const ry = 8 + rand() * 26;
    ctx.beginPath();
    ctx.ellipse(rand() * size, rand() * size, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine blade speckles.
  for (let i = 0; i < 16000; i += 1) {
    const shade = 105 + Math.floor(rand() * 90);
    const g = Math.min(235, shade + 18 + Math.floor(rand() * 22));
    const b = Math.max(48, Math.floor(shade * 0.62));
    ctx.fillStyle = `rgba(${shade}, ${g}, ${b}, ${0.14 + rand() * 0.24})`;
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillRect(x, y, 1 + rand() * 2, 1 + rand() * 2.5);
  }

  for (let i = 0; i < 2400; i += 1) {
    const light = rand() > 0.48;
    ctx.strokeStyle = light ? "rgba(210, 222, 162, 0.22)" : "rgba(62, 88, 42, 0.24)";
    ctx.lineWidth = 0.6 + rand() * 0.8;
    const x = rand() * size;
    const y = rand() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 3.2, y - 2 - rand() * 4.5);
    ctx.stroke();
  }

  return makeCanvasTexture(canvas, 34, 34, 8);
}

// Fine pale cool-grey architectural pea gravel surrounding the house foundation.
function createGravelTexture() {
  if (typeof document === "undefined") return null;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const rand = createRng(44109);
  ctx.fillStyle = "#b7b9b5";
  ctx.fillRect(0, 0, size, size);

  const palette = ["#cfd1cd", "#c1c3be", "#a5a8a3", "#8e918c", "#d8d9d4", "#989993"];
  for (let i = 0; i < 18000; i += 1) {
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    const r = 1.2 + rand() * 2.8;
    const x = rand() * size;
    const y = rand() * size;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.65 + rand() * 0.45), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return makeCanvasTexture(canvas, 4, 5, 8);
}

// Warm limestone / travertine terrace pavers for front entrance and walkway.
function createLimestonePaverTexture() {
  if (typeof document === "undefined") return null;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const rand = createRng(51971);
  ctx.fillStyle = "#b5aa97";
  ctx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const cellW = size / cols;
  const cellH = size / rows;
  const shades = ["#ddd4c2", "#d4c9b5", "#e2dac9", "#cbc0ab", "#d8ceba"];

  for (let r = 0; r < rows; r += 1) {
    const offset = r % 2 === 1 ? -cellW * 0.5 : 0;
    for (let c = -1; c <= cols; c += 1) {
      const x = c * cellW + offset + 3;
      const y = r * cellH + 3;
      const w = cellW - 6;
      const h = cellH - 6;
      ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
      ctx.fillRect(x, y, w, h);

      // Subtle natural stone grain.
      for (let s = 0; s < 55; s += 1) {
        const dark = rand() > 0.5;
        ctx.fillStyle = dark ? "rgba(115, 102, 84, 0.08)" : "rgba(255, 250, 240, 0.14)";
        const gx = x + rand() * w;
        const gy = y + rand() * h;
        ctx.fillRect(gx, gy, 3 + rand() * 14, 1 + rand() * 3);
      }
      ctx.fillStyle = "rgba(255, 252, 245, 0.22)";
      ctx.fillRect(x + 1, y + 1, w - 2, 2);
    }
  }
  return makeCanvasTexture(canvas, 2, 1.5, 8);
}

// Permeable grass-grid / turf-block lattice pavers (signature side paths in reference).
function createTurfGridTexture(repeatX = 1, repeatY = 5) {
  if (typeof document === "undefined") return null;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const rand = createRng(77213);
  // Light concrete/stone grid base.
  ctx.fillStyle = "#c8c4b8";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i += 1) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(245,242,235,0.2)" : "rgba(120,116,108,0.16)";
    ctx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  // Grass-filled cells arranged in a crisp lattice.
  const cols = 4;
  const rows = 4;
  const cw = size / cols;
  const ch = size / rows;
  const pad = 10;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const gx = c * cw + pad;
      const gy = r * ch + pad;
      const gw = cw - pad * 2;
      const gh = ch - pad * 2;
      ctx.fillStyle = rand() > 0.4 ? "#6d8b4e" : "#5e7b42";
      ctx.fillRect(gx, gy, gw, gh);
      // Grass blades inside each cell.
      for (let b = 0; b < 32; b += 1) {
        ctx.fillStyle = rand() > 0.45 ? "rgba(154,180,104,0.62)" : "rgba(58,82,38,0.55)";
        ctx.fillRect(gx + rand() * (gw - 2), gy + rand() * (gh - 2), 2 + rand() * 3, 2 + rand() * 3);
      }
      // Subtle recessed edge shadow.
      ctx.strokeStyle = "rgba(70, 72, 60, 0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(gx + 1, gy + 1, gw - 2, gh - 2);
    }
  }
  return makeCanvasTexture(canvas, repeatX, repeatY, 8);
}

// Low stacked-stone architectural boundary wall texture.
function createStackedStoneTexture(repeatX = 4, repeatY = 1) {
  if (typeof document === "undefined") return null;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const rand = createRng(30911);
  ctx.fillStyle = "#8d877b";
  ctx.fillRect(0, 0, size, size);

  const rowHeights = [34, 42, 30, 48, 36, 40, 32, 46, 38, 44, 34, 42, 46];
  const shades = ["#cbc4b6", "#bdb5a5", "#d4cdc0", "#a9a091", "#c2b9a8", "#b3aa99"];
  let y = 0;
  for (let r = 0; r < rowHeights.length && y < size; r += 1) {
    const h = rowHeights[r];
    let x = r % 2 === 0 ? 0 : -44;
    while (x < size) {
      const w = 68 + Math.floor(rand() * 88);
      ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      // Top highlight and bottom seam.
      ctx.fillStyle = "rgba(255, 252, 244, 0.25)";
      ctx.fillRect(x + 2, y + 2, w - 4, 2);
      ctx.fillStyle = "rgba(70, 64, 54, 0.22)";
      ctx.fillRect(x + 2, y + h - 4, w - 4, 2);
      x += w;
    }
    y += h;
  }
  return makeCanvasTexture(canvas, repeatX, repeatY, 8);
}

// White birch bark texture with subtle dark horizontal lenticels.
function createBirchBarkTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const rand = createRng(8123);
  ctx.fillStyle = "#e6e2da";
  ctx.fillRect(0, 0, 128, 256);

  for (let i = 0; i < 65; i += 1) {
    ctx.fillStyle = rand() > 0.35 ? "#57534c" : "#8b857b";
    const w = 10 + rand() * 34;
    const h = 1.5 + rand() * 3.5;
    ctx.fillRect(rand() * 128, rand() * 256, w, h);
  }
  return makeCanvasTexture(canvas, 1, 2, 4);
}

// Soft organic foliage sprig texture (alpha-cutout for airy, realistic trees & shrubs!).
function createLeafClusterTexture(colors, seedValue, density = 140) {
  if (typeof document === "undefined") return null;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const rand = createRng(seedValue);
  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Soft inner twigs for realism.
  ctx.strokeStyle = "rgba(62, 48, 34, 0.55)";
  ctx.lineWidth = 3;
  for (let b = 0; b < 5; b += 1) {
    const a = (b / 5) * Math.PI * 2 + rand() * 0.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 68, cy + Math.sin(a) * 68);
    ctx.stroke();
  }

  // Organic layered leaf dots radiating from cluster center.
  for (let i = 0; i < density; i += 1) {
    const angle = rand() * Math.PI * 2;
    const radius = Math.pow(rand(), 0.62) * (size * 0.43);
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    const rx = 6 + rand() * 12;
    const ry = 4 + rand() * 8;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Creates a reusable crossed-card canopy cluster so foliage looks airy from every angle.
function createLeafCardGeometry() {
  const planes = [];
  const rotations = [
    [0, 0, 0],
    [0, Math.PI / 3, 0.12],
    [0, -Math.PI / 3, -0.12],
    [Math.PI / 2.6, 0.4, 0.18],
  ];
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let vertexOffset = 0;

  const base = new THREE.PlaneGeometry(1, 1);
  const posAttr = base.attributes.position;
  const normAttr = base.attributes.normal;
  const uvAttr = base.attributes.uv;
  const idxAttr = base.index;
  const mat = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMat = new THREE.Matrix3();

  rotations.forEach(([rx, ry, rz]) => {
    euler.set(rx, ry, rz);
    q.setFromEuler(euler);
    mat.makeRotationFromQuaternion(q);
    normalMat.getNormalMatrix(mat);
    for (let i = 0; i < posAttr.count; i += 1) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(mat);
      n.fromBufferAttribute(normAttr, i).applyMatrix3(normalMat).normalize();
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      uvs.push(uvAttr.getX(i), uvAttr.getY(i));
    }
    for (let i = 0; i < idxAttr.count; i += 1) {
      indices.push(idxAttr.getX(i) + vertexOffset);
    }
    vertexOffset += posAttr.count;
    planes.push(base);
  });
  base.dispose();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

// Creates an arching ornamental grass tuft geometry (fountain grass / sedge).
function createGrassTuftGeometry() {
  const positions = [];
  const normals = [];
  const indices = [];
  const rand = createRng(99103);
  const blades = 16;
  let offset = 0;

  for (let i = 0; i < blades; i += 1) {
    const angle = (i / blades) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const h = 0.38 + rand() * 0.34;
    const lean = 0.24 + rand() * 0.26;
    const w = 0.032 + rand() * 0.015;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const px = -sa * w;
    const pz = ca * w;

    const p0 = [ca * 0.04 + px, 0, sa * 0.04 + pz];
    const p1 = [ca * 0.04 - px, 0, sa * 0.04 - pz];
    const p2 = [ca * (0.04 + lean * 0.5) + px * 0.55, h * 0.62, sa * (0.04 + lean * 0.5) + pz * 0.55];
    const p3 = [ca * (0.04 + lean * 0.5) - px * 0.55, h * 0.62, sa * (0.04 + lean * 0.5) - pz * 0.55];
    const p4 = [ca * (0.04 + lean), h * 0.88, sa * (0.04 + lean)];

    positions.push(...p0, ...p1, ...p2, ...p3, ...p4);
    for (let k = 0; k < 5; k += 1) normals.push(ca * 0.35, 0.9, sa * 0.35);
    indices.push(offset, offset + 1, offset + 2, offset + 1, offset + 3, offset + 2, offset + 2, offset + 3, offset + 4);
    offset += 5;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function InstancedGroup({ geometry, material, placements, castShadow = false, receiveShadow = true }) {
  const meshRef = useRef(null);
  useLayoutEffect(() => {
    if (!meshRef.current || placements.length === 0) return;
    const obj = new THREE.Object3D();
    placements.forEach(({ position, scale = [1, 1, 1], rotation = [0, 0, 0] }, idx) => {
      obj.position.set(position[0], position[1], position[2]);
      obj.scale.set(scale[0], scale[1], scale[2]);
      obj.rotation.set(rotation[0], rotation[1], rotation[2]);
      obj.updateMatrix();
      meshRef.current.setMatrixAt(idx, obj.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  if (placements.length === 0) return null;
  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, placements.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      frustumCulled={false}
    />
  );
}

// Helper to push trunk + angled branch segments + foliage pads for realistic architectural trees.
function buildTreeData() {
  const darkTrunks = [];
  const birchTrunks = [];
  const greenCanopy = [];
  const birchCanopy = [];
  const pineCanopy = [];
  const mapleCanopy = [];
  const bambooCulms = [];
  const bambooLeaves = [];

  const rand = createRng(20261224);

  const addDeciduous = (x, z, height = 3.8, spread = 1.65, isBirch = false) => {
    const trunkList = isBirch ? birchTrunks : darkTrunks;
    const canopyList = isBirch ? birchCanopy : greenCanopy;
    // Main trunk
    trunkList.push({
      position: [x, -0.12 + height * 0.42, z],
      scale: [isBirch ? 0.11 : 0.18, height * 0.85, isBirch ? 0.11 : 0.18],
      rotation: [(rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08],
    });
    // 3 secondary angled limbs
    for (let b = 0; b < 3; b += 1) {
      const a = (b / 3) * Math.PI * 2 + rand() * 0.7;
      const bLen = height * (0.34 + rand() * 0.12);
      const bx = x + Math.cos(a) * bLen * 0.38;
      const bz = z + Math.sin(a) * bLen * 0.38;
      trunkList.push({
        position: [bx, -0.12 + height * 0.62 + bLen * 0.25, bz],
        scale: [0.075, bLen, 0.075],
        rotation: [Math.sin(a) * 0.52, 0, -Math.cos(a) * 0.52],
      });
    }
    // Layered airy foliage cards
    const count = isBirch ? 13 : 11;
    for (let c = 0; c < count; c += 1) {
      const a = rand() * Math.PI * 2;
      const r = Math.pow(rand(), 0.7) * spread * 0.68;
      const cy = -0.12 + height * (isBirch ? 0.62 + rand() * 0.52 : 0.68 + rand() * 0.45);
      const s = (isBirch ? 1.3 : 1.55) + rand() * 0.85;
      canopyList.push({
        position: [x + Math.cos(a) * r, cy, z + Math.sin(a) * r],
        scale: [s, s * (isBirch ? 0.92 : 0.82), s],
        rotation: [(rand() - 0.5) * 0.35, rand() * Math.PI * 2, (rand() - 0.5) * 0.35],
      });
    }
  };

  // Sculpted cloud-pruned Japanese pine / Niwaki tree.
  const addPine = (x, z, height = 3.1) => {
    darkTrunks.push({
      position: [x, -0.12 + height * 0.35, z],
      scale: [0.16, height * 0.72, 0.16],
      rotation: [0.08, rand() * Math.PI * 2, -0.12],
    });
    const pads = [
      [0.0, height * 0.96, 0.0, 1.85],
      [0.95, height * 0.68, 0.45, 1.45],
      [-0.85, height * 0.72, -0.35, 1.5],
      [0.35, height * 0.52, -0.78, 1.3],
      [-0.45, height * 0.82, 0.75, 1.35],
    ];
    pads.forEach(([ox, oy, oz, ps]) => {
      darkTrunks.push({
        position: [x + ox * 0.52, -0.12 + oy * 0.88, z + oz * 0.52],
        scale: [0.065, Math.hypot(ox, oz) + 0.4, 0.065],
        rotation: [oz * 0.55, 0, -ox * 0.55],
      });
      pineCanopy.push({
        position: [x + ox, -0.12 + oy, z + oz],
        scale: [ps, ps * 0.46, ps],
        rotation: [0, rand() * Math.PI * 2, 0],
      });
      pineCanopy.push({
        position: [x + ox + 0.12, -0.12 + oy + 0.14, z + oz - 0.1],
        scale: [ps * 0.78, ps * 0.42, ps * 0.78],
        rotation: [0.05, rand() * Math.PI * 2, -0.05],
      });
    });
  };

  // Signature crimson Japanese Maple accent tree.
  const addMaple = (x, z, height = 2.75) => {
    darkTrunks.push({
      position: [x, -0.12 + height * 0.34, z],
      scale: [0.13, height * 0.7, 0.13],
      rotation: [0.1, rand() * Math.PI, 0.08],
    });
    for (let c = 0; c < 11; c += 1) {
      const a = rand() * Math.PI * 2;
      const r = Math.pow(rand(), 0.7) * 1.15;
      const cy = -0.12 + height * (0.58 + rand() * 0.42);
      const s = 1.2 + rand() * 0.65;
      mapleCanopy.push({
        position: [x + Math.cos(a) * r, cy, z + Math.sin(a) * r],
        scale: [s, s * 0.62, s],
        rotation: [(rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25],
      });
    }
  };

  // Bamboo cluster in corner.
  const addBamboo = (x, z, count = 12) => {
    for (let i = 0; i < count; i += 1) {
      const ox = (rand() - 0.5) * 1.6;
      const oz = (rand() - 0.5) * 1.1;
      const h = 3.2 + rand() * 1.8;
      bambooCulms.push({
        position: [x + ox, -0.12 + h / 2, z + oz],
        scale: [0.048, h, 0.048],
        rotation: [(rand() - 0.5) * 0.09, 0, (rand() - 0.5) * 0.09],
      });
      bambooLeaves.push({
        position: [x + ox, -0.12 + h * 0.88, z + oz],
        scale: [1.15, 0.85, 1.15],
        rotation: [0, rand() * Math.PI * 2, 0],
      });
      bambooLeaves.push({
        position: [x + ox, -0.12 + h * 0.66, z + oz],
        scale: [0.95, 0.68, 0.95],
        rotation: [0, rand() * Math.PI * 2, 0],
      });
    }
  };

  // --- Place trees to match reference architectural garden composition ---
  // Left side (-X): white-bark birch trees + deciduous shade trees along turf-grid path
  addBirch(-11.2, -2.8);
  addBirch(-11.5, -8.8);
  addBirch(-10.8, 3.8);
  addDeciduous(-10.6, 8.6, 3.4, 1.55, false);
  addDeciduous(-13.8, -5.8, 4.1, 1.8, false);
  addDeciduous(-6.2, -10.5, 3.5, 1.5, false);

  // Rear (-Z): balanced sculptural framing with Japanese Maple accent!
  addMaple(5.8, -9.8, 2.85);
  addPine(-1.5, -13.5, 3.3);
  addDeciduous(1.8, -11.6, 3.1, 1.4, false);
  addDeciduous(-5.8, -14.8, 3.7, 1.6, false);
  addDeciduous(6.8, -14.4, 3.8, 1.55, false);

  // Right side (+X): sculpted pines + shade trees + bamboo clump
  addPine(9.2, -1.6, 3.2);
  addPine(8.6, 4.4, 3.0);
  addPine(-6.8, 5.2, 2.85);
  addBamboo(11.4, -7.8, 14);
  addDeciduous(12.2, -3.2, 3.9, 1.7, false);
  addDeciduous(12.8, 2.2, 4.2, 1.85, false);
  addDeciduous(11.5, 9.2, 3.3, 1.55, false);
  addDeciduous(8.6, 12.2, 3.5, 1.6, false);

  function addBirch(x, z) {
    addDeciduous(x, z, 4.2 + rand() * 0.7, 1.55, true);
  }

  return { darkTrunks, birchTrunks, greenCanopy, birchCanopy, pineCanopy, mapleCanopy, bambooCulms, bambooLeaves };
}

// Builds raised planter beds, shrubs, ornamental grass tufts, and soft garden flowers.
function buildGardenPlanting() {
  const rand = createRng(55881);

  // Planter beds placed around the house & along the garden paths (matching reference photo).
  const beds = [
    // Front left & front right flanking limestone entry terrace
    { x: -3.2, z: 7.4, w: 2.35, d: 1.55 },
    { x: 3.1, z: 7.4, w: 2.2, d: 1.55 },
    // Side bed along the right (+X) foundation gravel strip
    { x: 6.45, z: -0.4, w: 1.65, d: 9.2 },
    // Side bed along the left (-X) foundation gravel strip
    { x: -6.45, z: -0.2, w: 1.6, d: 8.6 },
    // Rear accent beds along low stacked-stone garden wall
    { x: -4.2, z: -8.6, w: 5.2, d: 1.4 },
    { x: 5.2, z: -8.6, w: 5.0, d: 1.4 },
    // Outer side beds framing permeable turf-grid paths
    { x: -10.8, z: -0.4, w: 1.35, d: 14.0 },
    { x: 11.4, z: -0.2, w: 1.35, d: 13.5 },
  ];

  const shrubsDark = [];
  const shrubsLight = [];
  const grasses = [];
  const grassWarm = [];
  const flowersWhite = [];
  const flowersBlush = [];

  beds.forEach(({ x, z, w, d }) => {
    const area = w * d;
    const shrubCount = Math.max(3, Math.round(area * 0.85));
    const grassCount = Math.max(4, Math.round(area * 1.15));
    const flowerCount = Math.max(3, Math.round(area * 0.7));

    for (let i = 0; i < shrubCount; i += 1) {
      const px = x + (rand() - 0.5) * (w - 0.55);
      const pz = z + (rand() - 0.5) * (d - 0.55);
      const sr = 0.24 + rand() * 0.22;
      const entry = {
        position: [px, 0.08 + sr * 0.42, pz],
        scale: [sr * (1 + rand() * 0.35), sr * (0.72 + rand() * 0.25), sr * (1 + rand() * 0.35)],
        rotation: [0, rand() * Math.PI * 2, 0],
      };
      if (rand() > 0.45) shrubsDark.push(entry);
      else shrubsLight.push(entry);
    }

    for (let i = 0; i < grassCount; i += 1) {
      const px = x + (rand() - 0.5) * (w - 0.45);
      const pz = z + (rand() - 0.5) * (d - 0.45);
      const gs = 0.8 + rand() * 0.65;
      const entry = {
        position: [px, 0.06, pz],
        scale: [gs, gs * (0.85 + rand() * 0.5), gs],
        rotation: [0, rand() * Math.PI * 2, 0],
      };
      if (rand() > 0.55) grasses.push(entry);
      else grassWarm.push(entry);
    }

    for (let i = 0; i < flowerCount; i += 1) {
      const px = x + (rand() - 0.5) * (w - 0.4);
      const pz = z + (rand() - 0.5) * (d - 0.4);
      const fr = 0.065 + rand() * 0.05;
      const entry = {
        position: [px, 0.22 + rand() * 0.14, pz],
        scale: [fr, fr * 0.85, fr],
        rotation: [0, rand() * Math.PI, 0],
      };
      if (rand() > 0.45) flowersWhite.push(entry);
      else flowersBlush.push(entry);
    }
  });

  // Extra ornamental grass along the outer rear stone wall accents.
  for (let i = 0; i < 18; i += 1) {
    const px = -7.5 + rand() * 15.0;
    if (Math.abs(px) < 1.6) continue;
    const pz = -13.2 + (rand() - 0.5) * 1.4;
    const gs = 0.85 + rand() * 0.55;
    (rand() > 0.5 ? grasses : grassWarm).push({
      position: [px, -0.11, pz],
      scale: [gs, gs * 1.15, gs],
      rotation: [0, rand() * Math.PI * 2, 0],
    });
  }

  return { beds, shrubsDark, shrubsLight, grasses, grassWarm, flowersWhite, flowersBlush };
}

export default function SceneLighting() {
  const { currentLighting, lightingPreset, advancedLighting = {} } = useCustomization();

  const preset = SKY_PRESETS[lightingPreset] || SKY_PRESETS.afternoon;

  const textures = useMemo(() => ({
    grass: createGrassTexture(),
    gravel: createGravelTexture(),
    paver: createLimestonePaverTexture(),
    turfSide: createTurfGridTexture(1.5, 9),
    turfFront: createTurfGridTexture(1.4, 3.2),
    stoneWall: createStackedStoneTexture(5, 1),
    stoneWallShort: createStackedStoneTexture(2.6, 1),
    birchBark: createBirchBarkTexture(),
    leafGreen: createLeafClusterTexture(["#4f6f3b", "#648448", "#3e592d", "#749256", "#587840"], 1101, 150),
    leafBirch: createLeafClusterTexture(["#789855", "#8eae66", "#648245", "#a2bc74", "#70904e"], 2202, 130),
    leafPine: createLeafClusterTexture(["#36522e", "#446539", "#2a4124", "#507443", "#3c5a32"], 3303, 175),
    leafMaple: createLeafClusterTexture(["#a13d34", "#bc4b3f", "#822d26", "#ca6150", "#91332c"], 4404, 155),
    leafBamboo: createLeafClusterTexture(["#6f8d4e", "#82a05b", "#5c7740", "#94b06b"], 5505, 110),
  }), []);

  // Architectural pea-gravel apron framing the flat foundation cleanly.
  const gravelPerimeterGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-5.35, -6.95);
    shape.lineTo(5.35, -6.95);
    shape.lineTo(5.35, 6.95);
    shape.lineTo(-5.35, 6.95);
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

  const trees = useMemo(() => buildTreeData(), []);
  const garden = useMemo(() => buildGardenPlanting(), []);

  // Sleek dark architectural bollard lights (entry terrace + rear wall opening + side path).
  const bollards = useMemo(() => [
    [-1.4, 8.85], [1.4, 8.85],
    [-1.65, -9.4], [1.65, -9.4],
    [-7.8, 7.6], [7.8, 7.6],
  ].map(([x, z]) => ({
    body: { position: [x, 0.24, z] },
    lamp: { position: [x, 0.56, z] },
  })), []);

  // Low stacked-stone garden walls (matching reference layout).
  const stoneWalls = useMemo(() => [
    // Rear perimeter wall left & right with central garden gate opening
    { x: -5.4, z: -9.55, w: 7.4, h: 0.72, d: 0.34, long: true },
    { x: 5.4, z: -9.55, w: 7.4, h: 0.72, d: 0.34, long: true },
    // Right boundary stacked-stone wall
    { x: 12.2, z: -0.6, w: 0.34, h: 0.68, d: 18.2, long: true },
    // Left boundary stacked-stone wall
    { x: -11.6, z: -0.6, w: 0.34, h: 0.68, d: 18.2, long: true },
    // Short distant accent retaining walls in rear meadow
    { x: -5.2, z: -14.2, w: 5.2, h: 0.62, d: 0.32, long: false },
    { x: 6.2, z: -14.0, w: 4.8, h: 0.62, d: 0.32, long: false },
  ], []);

  const assets = useMemo(() => {
    const materials = {
      stoneCoping: new THREE.MeshStandardMaterial({ color: "#d8d1c2", roughness: 0.88, metalness: 0 }),
      planterSoil: new THREE.MeshStandardMaterial({ color: "#5e5346", roughness: 1, metalness: 0 }),
      stoneWallLong: new THREE.MeshStandardMaterial({ map: textures.stoneWall, roughness: 0.94, metalness: 0 }),
      stoneWallShort: new THREE.MeshStandardMaterial({ map: textures.stoneWallShort, roughness: 0.94, metalness: 0 }),
      darkTrunk: new THREE.MeshStandardMaterial({ color: "#4d3c30", roughness: 0.96, metalness: 0 }),
      birchTrunk: new THREE.MeshStandardMaterial({ map: textures.birchBark, roughness: 0.9, metalness: 0 }),
      bambooCulm: new THREE.MeshStandardMaterial({ color: "#687b47", roughness: 0.65, metalness: 0 }),
      canopyGreen: new THREE.MeshStandardMaterial({
        map: textures.leafGreen, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.88, metalness: 0,
      }),
      canopyBirch: new THREE.MeshStandardMaterial({
        map: textures.leafBirch, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.86, metalness: 0,
      }),
      canopyPine: new THREE.MeshStandardMaterial({
        map: textures.leafPine, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9, metalness: 0,
      }),
      canopyMaple: new THREE.MeshStandardMaterial({
        map: textures.leafMaple, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.84, metalness: 0,
      }),
      canopyBamboo: new THREE.MeshStandardMaterial({
        map: textures.leafBamboo, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.82, metalness: 0,
      }),
      shrubDark: new THREE.MeshStandardMaterial({ color: "#425937", roughness: 0.95, metalness: 0 }),
      shrubLight: new THREE.MeshStandardMaterial({ color: "#5e7849", roughness: 0.95, metalness: 0 }),
      grassBlade: new THREE.MeshStandardMaterial({ color: "#6d8850", roughness: 0.9, side: THREE.DoubleSide }),
      grassWarm: new THREE.MeshStandardMaterial({ color: "#b5ab7d", roughness: 0.92, side: THREE.DoubleSide }),
      flowerWhite: new THREE.MeshStandardMaterial({ color: "#f3efe4", roughness: 0.85 }),
      flowerBlush: new THREE.MeshStandardMaterial({ color: "#e5c2bb", roughness: 0.85 }),
      bollardBody: new THREE.MeshStandardMaterial({ color: "#2d3230", metalness: 0.65, roughness: 0.32 }),
      bollardLamp: new THREE.MeshStandardMaterial({
        color: "#f6d699", emissive: "#e8a94c", emissiveIntensity: 0.65, roughness: 0.25,
      }),
    };
    return {
      materials,
      trunkGeo: new THREE.CylinderGeometry(0.62, 1.0, 1, 8),
      leafClusterGeo: createLeafCardGeometry(),
      shrubGeo: new THREE.DodecahedronGeometry(1, 1),
      grassTuftGeo: createGrassTuftGeometry(),
      flowerGeo: new THREE.DodecahedronGeometry(1, 0),
      bollardGeo: new THREE.CylinderGeometry(0.07, 0.085, 0.72, 10),
      lampGeo: new THREE.CylinderGeometry(0.068, 0.068, 0.1, 10),
    };
  }, [textures]);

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
        Object.values(textures).forEach((tex) => tex?.dispose());
        gravelPerimeterGeometry.dispose();
        Object.values(assets.materials).forEach((mat) => mat.dispose());
        Object.entries(assets).forEach(([key, val]) => {
          if (key !== "materials") val.dispose();
        });
        pendingDisposal.current = null;
      }, 0);
    };
  }, [textures, gravelPerimeterGeometry, assets]);

  return (
    <>
      <color attach="background" args={[backgroundColor]} />
      <fog attach="fog" args={[fogColor, 34, 115]} />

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
        groundColor={preset.grass}
      />

      <directionalLight
        position={sunPosition}
        intensity={sunIntensity}
        color={sunColor}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.1}
        shadow-camera-far={60}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.00008}
        shadow-normalBias={0.025}
      />

      <directionalLight
        position={[-sunPosition[0] * 0.5, 4, -sunPosition[2] * 0.5]}
        intensity={ambientIntensity * 0.16}
        color={preset.background}
      />

      {/* Open sunlit rolling meadow ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial map={textures.grass} color="#ffffff" roughness={1} metalness={0} />
      </mesh>

      {/* Pale cool-grey architectural pea gravel apron around the flat foundation */}
      <mesh
        geometry={gravelPerimeterGeometry}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.102, 0]}
        receiveShadow
      >
        <meshStandardMaterial map={textures.gravel} color="#ffffff" roughness={0.96} metalness={0} />
      </mesh>

      {/* Warm limestone front entry terrace and broad shallow steps */}
      <mesh position={[0, -0.104, 7.55]} castShadow receiveShadow>
        <boxGeometry args={[6.2, 0.12, 2.75]} />
        <meshStandardMaterial map={textures.paver} color="#ffffff" roughness={0.9} metalness={0} />
      </mesh>
      <mesh position={[0, -0.112, 9.05]} castShadow receiveShadow>
        <boxGeometry args={[3.9, 0.08, 0.44]} />
        <meshStandardMaterial map={textures.paver} color="#ffffff" roughness={0.9} metalness={0} />
      </mesh>
      {/* Front entry straight limestone walkway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.111, 13.8]} receiveShadow>
        <planeGeometry args={[3.1, 9.2]} />
        <meshStandardMaterial map={textures.paver} color="#e8dfd0" roughness={0.92} metalness={0} />
      </mesh>

      {/* Signature permeable grass-grid / turf-block side paths */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-9.0, -0.112, -0.4]} receiveShadow>
        <planeGeometry args={[2.15, 18.2]} />
        <meshStandardMaterial map={textures.turfSide} color="#ffffff" roughness={0.96} metalness={0} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[9.25, -0.112, 2.2]} receiveShadow>
        <planeGeometry args={[2.15, 6.2]} />
        <meshStandardMaterial map={textures.turfFront} color="#ffffff" roughness={0.96} metalness={0} />
      </mesh>

      {/* Low stacked-stone garden walls with crisp limestone coping caps */}
      {stoneWalls.map((wall, idx) => (
        <group key={`wall_${idx}`} position={[wall.x, -0.12 + wall.h / 2, wall.z]}>
          <mesh
            castShadow
            receiveShadow
            material={wall.long ? assets.materials.stoneWallLong : assets.materials.stoneWallShort}
          >
            <boxGeometry args={[wall.w, wall.h, wall.d]} />
          </mesh>
          <mesh position={[0, wall.h / 2 + 0.03, 0]} castShadow receiveShadow material={assets.materials.stoneCoping}>
            <boxGeometry args={[wall.w + 0.08, 0.06, wall.d + 0.08]} />
          </mesh>
        </group>
      ))}

      {/* Raised stone-edged planter beds filled with soil */}
      {garden.beds.map((bed, idx) => (
        <group key={`bed_${idx}`} position={[bed.x, -0.12, bed.z]}>
          {/* Outer stone curb */}
          <mesh position={[0, 0.09, 0]} castShadow receiveShadow material={assets.materials.stoneCoping}>
            <boxGeometry args={[bed.w, 0.18, bed.d]} />
          </mesh>
          {/* Dark garden soil inlay */}
          <mesh position={[0, 0.185, 0]} receiveShadow material={assets.materials.planterSoil}>
            <boxGeometry args={[Math.max(0.2, bed.w - 0.18), 0.02, Math.max(0.2, bed.d - 0.18)]} />
          </mesh>
        </group>
      ))}

      {/* Layered garden shrubs, ornamental grasses, and soft flowers */}
      <InstancedGroup geometry={assets.shrubGeo} material={assets.materials.shrubDark} placements={garden.shrubsDark} castShadow />
      <InstancedGroup geometry={assets.shrubGeo} material={assets.materials.shrubLight} placements={garden.shrubsLight} castShadow />
      <InstancedGroup geometry={assets.grassTuftGeo} material={assets.materials.grassBlade} placements={garden.grasses} />
      <InstancedGroup geometry={assets.grassTuftGeo} material={assets.materials.grassWarm} placements={garden.grassWarm} />
      <InstancedGroup geometry={assets.flowerGeo} material={assets.materials.flowerWhite} placements={garden.flowersWhite} receiveShadow={false} />
      <InstancedGroup geometry={assets.flowerGeo} material={assets.materials.flowerBlush} placements={garden.flowersBlush} receiveShadow={false} />

      {/* Realistic multi-branch architectural trees: birch, shade, cloud-pruned pine, Japanese maple, bamboo */}
      <InstancedGroup geometry={assets.trunkGeo} material={assets.materials.darkTrunk} placements={trees.darkTrunks} castShadow />
      <InstancedGroup geometry={assets.trunkGeo} material={assets.materials.birchTrunk} placements={trees.birchTrunks} castShadow />
      <InstancedGroup geometry={assets.trunkGeo} material={assets.materials.bambooCulm} placements={trees.bambooCulms} castShadow />
      <InstancedGroup geometry={assets.leafClusterGeo} material={assets.materials.canopyGreen} placements={trees.greenCanopy} castShadow />
      <InstancedGroup geometry={assets.leafClusterGeo} material={assets.materials.canopyBirch} placements={trees.birchCanopy} castShadow />
      <InstancedGroup geometry={assets.leafClusterGeo} material={assets.materials.canopyPine} placements={trees.pineCanopy} castShadow />
      <InstancedGroup geometry={assets.leafClusterGeo} material={assets.materials.canopyMaple} placements={trees.mapleCanopy} castShadow />
      <InstancedGroup geometry={assets.leafClusterGeo} material={assets.materials.canopyBamboo} placements={trees.bambooLeaves} />

      {/* Sleek dark architectural bollard path lights */}
      <InstancedGroup geometry={assets.bollardGeo} material={assets.materials.bollardBody} placements={bollards.map((b) => b.body)} castShadow />
      <InstancedGroup geometry={assets.lampGeo} material={assets.materials.bollardLamp} placements={bollards.map((b) => b.lamp)} receiveShadow={false} />

      <Environment preset={typeof window !== "undefined" && new URLSearchParams(window.location.search).get("capture") === "1" ? "city" : (currentLighting.environmentPreset || "city")} environmentIntensity={0.35} />
    </>
  );
}
