import * as THREE from "three";

const MATERIALS = {
  "italian-marble": { base: "#f2f1ed", vein: "#9da1a3", roughness: 0.2, bumpScale: 0.012, repeat: [3, 4], pattern: "marble" },
  "emperador-marble": { base: "#594034", vein: "#c7a16b", roughness: 0.22, bumpScale: 0.014, repeat: [3, 4], pattern: "marble" },
  "calacatta-gold": { base: "#fbfaf6", vein: "#8f969b", accent: "#c8ad6d", roughness: 0.16, bumpScale: 0.014, repeat: [3, 4], pattern: "marble" },
  "vitrified-gloss": { base: "#e8e1d6", grout: "#bab3a9", roughness: 0.16, bumpScale: 0.008, repeat: [3, 4], pattern: "tile", divisions: 2 },
  "matte-porcelain": { base: "#aaa8a1", grout: "#85847e", roughness: 0.78, bumpScale: 0.018, repeat: [4, 5], pattern: "tile", divisions: 4 },
  "warm-oak": { base: "#b9824b", grain: "#77502e", roughness: 0.42, bumpScale: 0.026, repeat: [3, 2], pattern: "wood" },
  "walnut-herringbone": { base: "#50362c", grain: "#281d19", roughness: 0.4, bumpScale: 0.024, repeat: [4, 4], pattern: "herringbone" },
  terrazzo: { base: "#e5e1d8", roughness: 0.55, bumpScale: 0.016, repeat: [3, 4], pattern: "terrazzo" },
  microcement: { base: "#aaa9a5", roughness: 0.58, bumpScale: 0.012, repeat: [2, 3], pattern: "cement" },
};

const textureCache = new Map();
const TEXTURE_SIZE = 512;

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function colorForChannel(color, channel) {
  if (channel === "color") return color;
  return channel === "roughness" ? "#d0d0d0" : "#808080";
}

function drawTileGrid(context, size, divisions, channel, color) {
  const step = size / divisions;
  context.strokeStyle = channel === "color" ? color : channel === "roughness" ? "#f0f0f0" : "#505050";
  context.lineWidth = channel === "bump" ? 4 : 2;
  context.beginPath();
  for (let i = 0; i <= divisions; i += 1) {
    const edge = Math.round(i * step) + 0.5;
    context.moveTo(edge, 0);
    context.lineTo(edge, size);
    context.moveTo(0, edge);
    context.lineTo(size, edge);
  }
  context.stroke();
}

function drawMarble(context, finish, channel, random) {
  const { base, vein, accent } = finish;
  const size = TEXTURE_SIZE;

  if (channel === "color") {
    context.fillStyle = base;
    context.fillRect(0, 0, size, size);
    for (let i = 0; i < 42; i += 1) {
      const x = random() * size;
      const y = random() * size;
      const radius = 28 + random() * 110;
      const cloud = context.createRadialGradient(x, y, 0, x, y, radius);
      cloud.addColorStop(0, finish.pattern === "marble" && base === "#594034" ? "rgba(177, 132, 91, 0.12)" : "rgba(135, 142, 146, 0.08)");
      cloud.addColorStop(1, "rgba(255, 255, 255, 0)");
      context.fillStyle = cloud;
      context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  } else {
    context.fillStyle = channel === "roughness" ? "#d0d0d0" : "#808080";
    context.fillRect(0, 0, size, size);
  }

  const veinColor = channel === "color" ? vein : channel === "roughness" ? "#e8e8e8" : "#6f6f6f";
  const mainVeins = finish.base === "#fbfaf6" ? 7 : 6;
  for (let i = 0; i < mainVeins; i += 1) {
    const startY = random() * size;
    const endY = random() * size;
    const width = 1 + random() * (finish.base === "#fbfaf6" ? 3 : 1.8);
    context.strokeStyle = channel === "color" ? `${veinColor}${finish.base === "#fbfaf6" ? "99" : "7f"}` : veinColor;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(-8, startY);
    context.bezierCurveTo(size * 0.28, startY + (random() - 0.5) * 180, size * 0.62, endY + (random() - 0.5) * 120, size + 8, endY);
    context.stroke();

    if (accent && channel === "color" && i % 2 === 0) {
      context.strokeStyle = `${accent}88`;
      context.lineWidth = 1 + random();
      context.beginPath();
      context.moveTo(size * 0.1, startY + 6);
      context.bezierCurveTo(size * 0.35, startY + 24, size * 0.6, endY - 18, size * 0.88, endY - 5);
      context.stroke();
    }
  }
}

function drawWood(context, finish, channel, random, herringbone = false) {
  const size = TEXTURE_SIZE;
  const base = colorForChannel(finish.base, channel);
  context.fillStyle = base;
  context.fillRect(0, 0, size, size);

  if (herringbone) {
    const cell = 64;
    for (let y = 0; y < size; y += cell) {
      for (let x = 0; x < size; x += cell) {
        const vertical = (Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0;
        const plank = channel === "color" ? (vertical ? "#634332" : "#76513d") : channel === "roughness" ? "#d0d0d0" : "#858585";
        context.fillStyle = plank;
        context.fillRect(x + 1, y + 1, vertical ? cell / 2 - 2 : cell - 2, vertical ? cell - 2 : cell / 2 - 2);
        context.fillStyle = channel === "color" ? "#392820" : channel === "roughness" ? "#eeeeee" : "#525252";
        context.fillRect(x + 1, y + 1, cell - 2, 1.5);
        context.fillRect(x + 1, y + 1, 1.5, cell - 2);
      }
    }
  } else {
    const plankCount = 3;
    const plankWidth = size / plankCount;
    for (let plank = 0; plank < plankCount; plank += 1) {
      const left = plank * plankWidth;
      const shade = channel === "color" ? (plank % 2 ? "#c18d55" : "#aa7545") : channel === "roughness" ? "#d8d8d8" : "#818181";
      context.fillStyle = shade;
      context.fillRect(left + 2, 0, plankWidth - 3, size);
      context.strokeStyle = channel === "color" ? "#714c2e" : channel === "roughness" ? "#eeeeee" : "#515151";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(left + plankWidth - 1, 0);
      context.lineTo(left + plankWidth - 1, size);
      context.stroke();
      for (let i = 0; i < 26; i += 1) {
        const grainX = left + 6 + random() * (plankWidth - 12);
        context.strokeStyle = channel === "color" ? `rgba(88, 53, 29, ${0.05 + random() * 0.11})` : channel === "roughness" ? "rgba(210,210,210,0.16)" : "rgba(110,110,110,0.2)";
        context.lineWidth = 0.7 + random() * 1.5;
        context.beginPath();
        context.moveTo(grainX, 0);
        context.bezierCurveTo(grainX + (random() - 0.5) * 18, size * 0.3, grainX + (random() - 0.5) * 22, size * 0.7, grainX + (random() - 0.5) * 12, size);
        context.stroke();
      }
      if (plank % 2 === 1) {
        context.fillStyle = channel === "color" ? "#805737" : channel === "roughness" ? "#e0e0e0" : "#606060";
        context.fillRect(left, size / 3, plankWidth, 2);
        context.fillRect(left, size * 0.72, plankWidth, 2);
      }
    }
  }
}

function drawTerrazzo(context, channel, random) {
  context.fillStyle = channel === "color" ? "#e6e2d9" : channel === "roughness" ? "#cfcfcf" : "#808080";
  context.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  const chips = ["#817a70", "#c2b399", "#9baba8", "#6f7475", "#d0c3a9"];
  for (let i = 0; i < 1500; i += 1) {
    context.fillStyle = channel === "color" ? chips[Math.floor(random() * chips.length)] : channel === "roughness" ? "#e0e0e0" : "#a0a0a0";
    context.save();
    context.translate(random() * TEXTURE_SIZE, random() * TEXTURE_SIZE);
    context.rotate(random() * Math.PI);
    context.fillRect(-1 - random() * 2, -1 - random() * 3, 2 + random() * 5, 2 + random() * 7);
    context.restore();
  }
}

function drawCement(context, channel, random) {
  const base = channel === "color" ? "#aaa9a5" : channel === "roughness" ? "#c8c8c8" : "#808080";
  context.fillStyle = base;
  context.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
  for (let i = 0; i < 140; i += 1) {
    const x = random() * TEXTURE_SIZE;
    const y = random() * TEXTURE_SIZE;
    const radius = 10 + random() * 65;
    const shade = channel === "color" ? (random() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(50,50,50,0.06)") : channel === "roughness" ? "rgba(255,255,255,0.12)" : "rgba(100,100,100,0.13)";
    const cloud = context.createRadialGradient(x, y, 0, x, y, radius);
    cloud.addColorStop(0, shade);
    cloud.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = cloud;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
}

function createCanvasTexture(finish, channel, seedOffset) {
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const context = canvas.getContext("2d");
  const random = seededRandom([...finish].reduce((seed, char) => seed + char.charCodeAt(0), seedOffset));
  const settings = MATERIALS[finish];

  if (settings.pattern === "marble") drawMarble(context, settings, channel, random);
  else if (settings.pattern === "tile") {
    context.fillStyle = colorForChannel(settings.base, channel);
    context.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
    drawTileGrid(context, TEXTURE_SIZE, settings.divisions, channel, settings.grout);
    for (let i = 0; i < 450; i += 1) {
      const x = random() * TEXTURE_SIZE;
      const y = random() * TEXTURE_SIZE;
      context.fillStyle = channel === "color" ? "rgba(60,60,60,0.035)" : "rgba(150,150,150,0.08)";
      context.fillRect(x, y, 1 + random() * 2, 1 + random() * 2);
    }
  } else if (settings.pattern === "wood") drawWood(context, settings, channel, random);
  else if (settings.pattern === "herringbone") drawWood(context, settings, channel, random, true);
  else if (settings.pattern === "terrazzo") drawTerrazzo(context, channel, random);
  else drawCement(context, channel, random);

  if (channel === "roughness") {
    const roughness = Math.round(settings.roughness * 255);
    context.globalCompositeOperation = "multiply";
    context.fillStyle = `rgb(${roughness},${roughness},${roughness})`;
    context.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
    context.globalCompositeOperation = "source-over";
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...settings.repeat);
  texture.anisotropy = 4;
  if (channel === "color") texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function getFloorMaterialTextures(finish) {
  if (!MATERIALS[finish]) return null;
  if (!textureCache.has(finish)) {
    textureCache.set(finish, {
      color: createCanvasTexture(finish, "color", 21),
      roughness: createCanvasTexture(finish, "roughness", 37),
      bump: createCanvasTexture(finish, "bump", 59),
      roughnessValue: MATERIALS[finish].roughness,
      bumpScale: MATERIALS[finish].bumpScale,
      environmentIntensity: MATERIALS[finish].roughness < 0.3 ? 0.55 : 0.3,
    });
  }
  return textureCache.get(finish);
}
