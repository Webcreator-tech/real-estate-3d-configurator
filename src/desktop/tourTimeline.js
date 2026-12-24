// Single source of truth for the 32-second intro tour video timeline.
// Imported by both TourCaptureDirector.jsx (video render) and generate-audio.mjs (soundtrack + SFX).

export const TOUR_DURATION = 32.0;
export const TOUR_FPS = 24;

// Exact default exterior camera matching Screenshot #1 and DesktopCamera.jsx
export const HOME_CAMERA = {
  position: [10, 8, 10],
  target: [0, 1.6, 0],
  fov: 45,
};

// Curated furniture staged sequentially during Act 3 (Top View)
// Room bounds from src/state/furniturePlacement.js:
//   living:  x [-1.15, 4.03], z [-1.52, 5.84]  (main door +Z, east window +X)
//   bedroom: x [-1.15, 4.03], z [-5.84, -1.77]
//   kitchen: x [-3.94, -1.40], z [-1.52, 5.84]
//   utility: x [-3.94, -1.40], z [-5.84, -1.75]
export const STAGED_FURNITURE = [
  {
    at: 8.2,
    id: "tour_dining",
    type: "dining_table",
    name: "Oak Dining Set",
    position: [1.6, 0, 1.35],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    color: "#8D6E63",
  },
  {
    at: 8.6,
    id: "tour_rug",
    type: "rug",
    name: "Woven Area Rug",
    position: [1.45, 0, 3.65],
    rotation: [0, 0, 0],
    scale: [1.05, 1, 1.05],
    color: "#C4B199",
  },
  {
    at: 8.95,
    id: "tour_sofa",
    type: "sofa",
    name: "Contemporary Sofa",
    position: [1.45, 0, 4.25],
    rotation: [0, Math.PI, 0],
    scale: [1, 1, 1],
    color: "#4B5D6B",
  },
  {
    at: 9.25,
    id: "tour_coffee",
    type: "coffee_table",
    name: "Round Coffee Table",
    position: [1.45, 0, 3.3],
    rotation: [0, 0, 0],
    scale: [0.9, 1, 0.9],
    color: "#3A312A",
  },
  {
    at: 9.55,
    id: "tour_armchair",
    type: "armchair",
    name: "Lounge Armchair",
    position: [0.05, 0, 3.45],
    rotation: [0, Math.PI / 2.6, 0],
    scale: [0.92, 0.92, 0.92],
    color: "#C89552",
  },
  {
    at: 9.85,
    id: "tour_plant",
    type: "indoor_plant",
    name: "Potted Monstera",
    position: [3.4, 0, 0.15],
    rotation: [0, 0, 0],
    scale: [1.0, 1.0, 1.0],
    color: "#3B8F60",
  },
  {
    at: 10.15,
    id: "tour_lamp",
    type: "floor_lamp",
    name: "Arc Floor Lamp",
    position: [3.2, 0, 4.5],
    rotation: [0, -Math.PI * 0.75, 0],
    scale: [1, 1, 1],
    color: "#C6A164",
    options: { powerOn: true },
  },
  {
    at: 10.45,
    id: "tour_bed",
    type: "bed",
    name: "Minimalist Bed",
    position: [1.65, 0, -4.35],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    color: "#E4E6E8",
  },
  {
    at: 10.75,
    id: "tour_bedlamp",
    type: "bedside_lamp",
    name: "Bedside Lamp & Table",
    position: [3.05, 0, -4.85],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    color: "#D7B98B",
    options: { powerOn: true },
  },
  {
    at: 11.05,
    id: "tour_wardrobe",
    type: "wardrobe",
    name: "Wardrobe",
    position: [-0.15, 0, -4.65],
    rotation: [0, Math.PI / 2, 0],
    scale: [0.95, 0.95, 0.95],
    color: "#B49172",
  },
  {
    at: 11.35,
    id: "tour_kitchen",
    type: "kitchen_counter",
    name: "Kitchen Cabinet",
    position: [-3.35, 0, 0.85],
    rotation: [0, Math.PI / 2, 0],
    scale: [1, 1, 1],
    color: "#C8B39A",
  },
  {
    at: 11.65,
    id: "tour_fridge",
    type: "refrigerator",
    name: "Tall Refrigerator",
    position: [-3.35, 0, -0.65],
    rotation: [0, Math.PI / 2, 0],
    scale: [1, 1, 1],
    color: "#A5ACAE",
  },
  {
    at: 11.95,
    id: "tour_range",
    type: "range",
    name: "Oven & Cooktop",
    position: [-3.35, 0, 2.35],
    rotation: [0, Math.PI / 2, 0],
    scale: [1, 1, 1],
    color: "#868D90",
    options: { powerOn: true },
  },
];

// Wall palettes cycled during Act 5 (interior dining/living shot)
export const WALL_SEQUENCE = [
  { at: 0.0, hex: null, name: "Original", roughness: 0.85, metalness: 0 },
  { at: 16.4, hex: "#F5F2EB", name: "Warm White", roughness: 0.85, metalness: 0 },
  { at: 17.3, hex: "#B7C4B7", name: "Sage Mist", roughness: 0.8, metalness: 0 },
  { at: 18.2, hex: "#C77D67", name: "Warm Terracotta", roughness: 0.8, metalness: 0 },
  { at: 19.1, hex: "#2B3A42", name: "Midnight Accent", roughness: 0.7, metalness: 0.05 },
  // Switch back to crisp neutral before exact end frame lock
  { at: 29.8, hex: null, name: "Original", roughness: 0.85, metalness: 0 },
];

// Floor finishes cycled during Act 6
export const FLOOR_SEQUENCE = [
  { at: 0.0, id: "default", name: "Original" },
  { at: 14.8, id: "warm-oak", name: "Warm Oak Hardwood" },
  { at: 20.8, id: "calacatta-gold", name: "Calacatta Gold" },
  { at: 21.8, id: "terrazzo", name: "Modern Terrazzo" },
  { at: 22.7, id: "walnut-herringbone", name: "Dark Walnut Herringbone" },
  { at: 23.5, id: "warm-oak", name: "Warm Oak Hardwood" },
  { at: 29.8, id: "default", name: "Original" },
];

// Natural daylight presets cycled during Act 7
// Use afternoon env preset + rich custom sun params during capture to avoid async HDR stall
export const LIGHTING_SEQUENCE = [
  { at: 0.0, id: "morning", label: "Morning Sun", sun: { sunAzimuth: 45, sunElevation: 26, sunIntensity: 2.6, ambientIntensity: 0.95, sunColor: "#FFE3C2" } },
  { at: 7.4, id: "afternoon", label: "Afternoon Daylight", sun: { sunAzimuth: 45, sunElevation: 45, sunIntensity: 3.0, ambientIntensity: 1.2, sunColor: "#FFFFFF" } },
  { at: 24.4, id: "morning", label: "Morning Sun", sun: { sunAzimuth: 52, sunElevation: 24, sunIntensity: 2.7, ambientIntensity: 0.95, sunColor: "#FFD9AC" } },
  { at: 25.5, id: "afternoon", label: "Afternoon Daylight", sun: { sunAzimuth: 45, sunElevation: 46, sunIntensity: 3.1, ambientIntensity: 1.2, sunColor: "#FFFFFF" } },
  { at: 26.5, id: "evening", label: "Golden Dusk", sun: { sunAzimuth: 98, sunElevation: 16, sunIntensity: 2.8, ambientIntensity: 0.72, sunColor: "#FF9B54" } },
  { at: 29.8, id: "afternoon", label: "Afternoon Daylight", sun: { sunAzimuth: 45, sunElevation: 45, sunIntensity: 3.0, ambientIntensity: 1.2, sunColor: "#FFFFFF" } },
];

// Smooth camera keyframes — interpolated piecewise with smoothstep/Catmull-Rom
export const CAMERA_KEYFRAMES = [
  // Act 1 — Unobstructed Warm Morning Exterior Approach (stays clear of trees at [9, 9])
  { t: 0.0, pos: [2.6, 4.4, 16.0], target: [0.0, 1.3, 0.2], fov: 45 },
  { t: 2.2, pos: [5.4, 6.0, 13.8], target: [0.0, 1.3, 0.0], fov: 45 },
  { t: 4.0, pos: [8.4, 7.8, 11.4], target: [0.0, 1.3, 0.0], fov: 45 },

  // Act 2 — Rise slightly & open Features / Ceiling OFF
  { t: 5.5, pos: [10.0, 9.6, 9.6], target: [0.0, 0.8, 0.2], fov: 45 },
  { t: 7.3, pos: [6.4, 14.0, 8.8], target: [0.0, 0.2, 0.2], fov: 42 },

  // Act 3 — Crisp Top View Staging (flat framed slightly right so left drawer never overlaps it)
  { t: 7.9, pos: [-1.4, 24.5, 0.4], target: [-1.4, 0.0, 0.0], fov: 38 },
  { t: 10.2, pos: [-1.2, 23.5, 0.3], target: [-1.2, 0.0, 0.0], fov: 37 },
  { t: 12.2, pos: [-1.0, 22.8, 0.2], target: [-1.0, 0.0, 0.0], fov: 36 },

  // Act 4 — Signature flowing dive into the dining & living room!
  { t: 13.3, pos: [2.0, 9.5, 2.8], target: [1.5, 0.6, 1.8], fov: 48 },
  { t: 14.7, pos: [0.85, 2.05, -0.35], target: [1.75, 1.12, 3.6], fov: 56 },
  { t: 16.2, pos: [0.55, 1.65, -0.35], target: [1.85, 1.08, 3.8], fov: 58 },

  // Act 5 — Wall Colors & Finish showcase (matches Screenshot #4 vibe cleanly!)
  { t: 18.0, pos: [0.45, 1.68, -0.25], target: [1.95, 1.1, 3.7], fov: 58 },
  { t: 20.2, pos: [0.35, 1.72, -0.15], target: [2.05, 1.08, 3.5], fov: 58 },

  // Act 6 — Flooring showcase (tilted down to reveal full marble / oak / walnut floor!)
  { t: 21.5, pos: [0.2, 1.85, 0.05], target: [1.7, 0.45, 3.3], fov: 59 },
  { t: 23.9, pos: [0.45, 1.8, 0.25], target: [1.65, 0.48, 3.8], fov: 58 },

  // Act 7 — Natural Daylight transformation across interior & window
  { t: 25.2, pos: [0.15, 1.66, 0.55], target: [2.6, 1.15, 3.0], fov: 58 },
  { t: 27.3, pos: [0.3, 1.68, 0.85], target: [2.2, 1.1, 4.3], fov: 57 },

  // Act 8 — Graceful pull out & 360° Aerial sweep (clear exterior)
  { t: 28.4, pos: [6.8, 7.6, 13.0], target: [0.0, 1.4, 0.4], fov: 46 },
  { t: 29.7, pos: [11.2, 8.6, 9.6], target: [0.0, 1.5, 0.0], fov: 45 },

  // Act 9 — Exact seamless lock to Screenshot #1 (Orbit Overview)
  { t: 30.6, pos: [10.0, 8.0, 10.0], target: [0.0, 1.6, 0.0], fov: 45 },
  { t: 32.0, pos: [10.0, 8.0, 10.0], target: [0.0, 1.6, 0.0], fov: 45 },
];

// Editorial on-screen text captions — crisp, minimal, encouraging
export const CAPTIONS = [
  {
    from: 0.35,
    to: 3.75,
    eyebrow: "THE GRAND FLAT",
    title: "Your Dream Home, In Your Hands",
    subtitle: "Interactive 3D Architectural Configurator",
    position: "hero-bottom",
  },
  {
    from: 4.3,
    to: 7.25,
    eyebrow: "FEATURES MENU",
    title: "Every Tool, One Click Away",
    subtitle: "Toggle the ceiling off to explore the full floorplan",
    position: "bottom-right",
  },
  {
    from: 7.8,
    to: 12.25,
    eyebrow: "TOP VIEW · FURNITURE STAGING",
    title: "Furnish Every Room Effortlessly",
    subtitle: "Add, drag, rotate & arrange 25+ curated pieces",
    position: "bottom-right",
  },
  {
    from: 13.4,
    to: 16.0,
    eyebrow: "EXPLORE & EDIT",
    title: "Step Inside & Feel at Home",
    subtitle: "Walk freely room-to-room with WASD or mouse look",
    position: "bottom-right",
  },
  {
    from: 16.4,
    to: 20.1,
    eyebrow: "WALL COLORS & FINISH",
    title: "Craft Your Signature Mood",
    subtitle: "Tap any wall in 3D · 20 shades in matte, satin & gloss",
    position: "bottom-right",
  },
  {
    from: 20.6,
    to: 23.9,
    eyebrow: "PREMIUM FLOORING",
    title: "Marble, Hardwood & Terrazzo",
    subtitle: "Switch floor materials across the entire interior instantly",
    position: "bottom-right",
  },
  {
    from: 24.3,
    to: 27.3,
    eyebrow: "NATURAL DAYLIGHT",
    title: "Morning Sun to Golden Dusk",
    subtitle: "Preview real-time sun angles, shadows & warmth",
    position: "bottom-right",
  },
  {
    from: 27.7,
    to: 29.75,
    eyebrow: "360° AERIAL · SHARE LINK",
    title: "Love It? Share It in One Click",
    subtitle: "Now it’s your turn to design",
    position: "bottom-right",
  },
];

// Audio sync events for scripts/generate-audio.mjs
export const AUDIO_EVENTS = {
  whooshes: [3.9, 7.35, 12.45, 27.35, 29.65],
  uiClicks: [4.2, 4.8, 7.75, 16.25, 20.5, 24.2],
  furnitureChimes: STAGED_FURNITURE.map((f) => f.at),
  wallClicks: [16.4, 17.3, 18.2, 19.1],
  floorClicks: [20.8, 21.8, 22.7, 23.5],
  lightClicks: [24.4, 25.5, 26.5],
  finaleResolve: 30.1,
};
