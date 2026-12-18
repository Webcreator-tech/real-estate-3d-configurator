import React, { createContext, useContext, useState, useCallback, useMemo } from "react";
import { compressSync, decompressSync, strFromU8, strToU8 } from "fflate";

export const WALL_COLORS_PALETTE = [
  { name: "Warm White", hex: "#F5F2EB", roughness: 0.85, metalness: 0.0 },
  { name: "Crisp Alabaster", hex: "#FFFFFF", roughness: 0.85, metalness: 0.0 },
  { name: "Soft Linen", hex: "#E9E3D5", roughness: 0.88, metalness: 0.0 },
  { name: "Nordic Greige", hex: "#CFC7BA", roughness: 0.85, metalness: 0.0 },
  { name: "Sage Mist", hex: "#B7C4B7", roughness: 0.8, metalness: 0.0 },
  { name: "Warm Terracotta", hex: "#C77D67", roughness: 0.8, metalness: 0.0 },
  { name: "Coastal Haze", hex: "#9AB1BC", roughness: 0.75, metalness: 0.0 },
  { name: "Midnight Accent", hex: "#2B3A42", roughness: 0.7, metalness: 0.05 },
  { name: "Modern Charcoal", hex: "#3A3D40", roughness: 0.75, metalness: 0.05 },
  { name: "Earthy Clay", hex: "#B88E74", roughness: 0.8, metalness: 0.0 },
];

export const LIGHTING_PRESETS = {
  morning: {
    id: "morning",
    name: "Morning Sun",
    description: "Soft dawn light casting gentle warm shadows",
    sunPosition: [8, 6, 8],
    sunAzimuth: 45,
    sunElevation: 26,
    sunColor: "#FFE3C2",
    sunIntensity: 2.6,
    ambientIntensity: 0.95,
    environmentPreset: "apartment",
    skyTint: "#FFEEDB",
  },
  afternoon: {
    id: "afternoon",
    name: "Afternoon Daylight",
    description: "Crisp, bright natural daylight filling every room",
    sunPosition: [5, 10, 5],
    sunAzimuth: 45,
    sunElevation: 45,
    sunColor: "#FFFFFF",
    sunIntensity: 3.0,
    ambientIntensity: 1.2,
    environmentPreset: "city",
    skyTint: "#F0F6FF",
  },
  evening: {
    id: "evening",
    name: "Golden Dusk",
    description: "Atmospheric golden hour with deep amber tones",
    sunPosition: [-8, 3.5, -6],
    sunAzimuth: 233,
    sunElevation: 18,
    sunColor: "#FFA366",
    sunIntensity: 2.2,
    ambientIntensity: 0.7,
    environmentPreset: "sunset",
    skyTint: "#FFD2B3",
  },
};

export const FURNITURE_CATALOG = [
  {
    type: "sofa",
    name: "Contemporary Sofa",
    defaultDimensions: [2.2, 0.8, 0.95],
    defaultScale: [1, 1, 1],
    defaultColor: "#4A5568",
    category: "Living Room",
  },
  {
    type: "dining_table",
    name: "Oak Dining Set",
    defaultDimensions: [1.8, 0.75, 1.0],
    defaultScale: [1, 1, 1],
    defaultColor: "#8D6E63",
    category: "Dining",
  },
  {
    type: "bed",
    name: "Minimalist Bed",
    defaultDimensions: [2.0, 0.9, 1.8],
    defaultScale: [1, 1, 1],
    defaultColor: "#E2E8F0",
    category: "Bedroom",
  },
  {
    type: "coffee_table",
    name: "Round Coffee Table",
    defaultDimensions: [0.9, 0.45, 0.9],
    defaultScale: [1, 1, 1],
    defaultColor: "#2D3748",
    category: "Living Room",
  },
  {
    type: "armchair",
    name: "Lounge Armchair",
    defaultDimensions: [0.9, 0.85, 0.85],
    defaultScale: [1, 1, 1],
    defaultColor: "#D69E2E",
    category: "Living Room",
  },
  {
    type: "indoor_plant",
    name: "Potted Monstera",
    defaultDimensions: [0.6, 1.4, 0.6],
    defaultScale: [1, 1, 1],
    defaultColor: "#38A169",
    category: "Decor",
  },
];

export const FLOOR_FINISHES = [
  { id: "default", name: "Original / Default", swatch: "#ddd8cd" },
  { id: "italian-marble", name: "Italian White Marble", swatch: "linear-gradient(135deg, #f7f6f2 43%, #aaaeb1 45%, #f7f6f2 48%)" },
  { id: "emperador-marble", name: "Emperador Dark Marble", swatch: "linear-gradient(135deg, #4e392f 42%, #c4a16c 45%, #4e392f 48%)" },
  { id: "calacatta-gold", name: "Calacatta Gold", swatch: "linear-gradient(135deg, #fffefa 38%, #92999d 41%, #d0b77e 43%, #fffefa 47%)" },
  { id: "vitrified-gloss", name: "Glossy Vitrified Tile", swatch: "linear-gradient(90deg, transparent 49%, #a9a39b 50%, transparent 51%), linear-gradient(0deg, #eee8dd 49%, #b7b0a7 50%, #eee8dd 51%)" },
  { id: "matte-porcelain", name: "Matte Porcelain / Stone", swatch: "linear-gradient(90deg, transparent 49%, #a4a099 50%, transparent 51%), linear-gradient(0deg, #b9b6af 49%, #8d8b85 50%, #b9b6af 51%)" },
  { id: "warm-oak", name: "Warm Oak Hardwood", swatch: "repeating-linear-gradient(90deg, #bc8952 0 8px, #d0a26c 8px 16px, #a87543 16px 17px)" },
  { id: "walnut-herringbone", name: "Dark Walnut Herringbone", swatch: "repeating-conic-gradient(#4d3328 0% 25%, #684638 0% 50%) 0 / 14px 14px" },
  { id: "terrazzo", name: "Modern Terrazzo", swatch: "radial-gradient(circle at 20% 28%, #928a7f 0 2px, transparent 2.5px), radial-gradient(circle at 68% 70%, #b1a184 0 2px, transparent 2.5px), #e8e4dc" },
  { id: "microcement", name: "Polished Microcement", swatch: "linear-gradient(140deg, #aaa9a5, #c4c2bd 48%, #9e9d99)" },
];

const SHARE_CONFIG_VERSION = 1;
const WALL_FINISHES = new Set(["matte", "satin", "gloss"]);
const FLOOR_FINISH_IDS = new Set(FLOOR_FINISHES.map(({ id }) => id));
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function boundedNumber(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function sanitizeColorData(value) {
  if (!isPlainObject(value)) return null;
  const hex = typeof value.hex === "string" && HEX_COLOR.test(value.hex)
    ? value.hex
    : typeof value.color === "string" && HEX_COLOR.test(value.color)
      ? value.color
      : null;
  if (!hex) return null;

  return {
    ...(typeof value.name === "string" ? { name: value.name.slice(0, 80) } : {}),
    hex,
    roughness: boundedNumber(value.roughness, 0, 1, 0.85),
    metalness: boundedNumber(value.metalness, 0, 1, 0),
  };
}

function sanitizeWallColors(value) {
  if (!isPlainObject(value)) return {};
  return Object.fromEntries(
    Object.entries(value)
      .filter(([name]) => name.length > 0 && name.length <= 128)
      .map(([name, color]) => [name, sanitizeColorData(color)])
      .filter(([, color]) => color !== null)
  );
}

function sanitizeVector(value, fallback, min, max) {
  if (!Array.isArray(value) || value.length !== 3) return fallback;
  return value.map((component, index) => boundedNumber(component, min, max, fallback[index]));
}

function sanitizeFurniture(value) {
  if (!Array.isArray(value)) return [];
  const allowedTypes = new Set(FURNITURE_CATALOG.map((item) => item.type));

  return value.slice(0, 100).flatMap((item) => {
    if (!isPlainObject(item) || !allowedTypes.has(item.type)) return [];
    const catalogItem = FURNITURE_CATALOG.find((entry) => entry.type === item.type);
    const color = typeof item.color === "string" && HEX_COLOR.test(item.color)
      ? item.color
      : catalogItem.defaultColor;
    const options = isPlainObject(item.options)
      ? Object.fromEntries(
          Object.entries(item.options)
            .filter(([key, option]) => key.length <= 64 && ["string", "number", "boolean"].includes(typeof option))
            .map(([key, option]) => [key, typeof option === "number" ? boundedNumber(option, -100000, 100000, 0) : option])
        )
      : undefined;

    return [{
      id: typeof item.id === "string" && item.id.length <= 128 ? item.id : `shared_${item.type}`,
      type: item.type,
      name: typeof item.name === "string" && item.name.length <= 128 ? item.name : catalogItem.name,
      position: sanitizeVector(item.position, [0, 0, 0], -100, 100),
      rotation: sanitizeVector(item.rotation, [0, 0, 0], -1000, 1000),
      scale: sanitizeVector(item.scale, catalogItem.defaultScale, 0.01, 100),
      color,
      ...(typeof item.visible === "boolean" ? { visible: item.visible } : {}),
      ...(options ? { options } : {}),
    }];
  });
}

function sanitizeShareConfig(value) {
  if (!isPlainObject(value) || value.version !== SHARE_CONFIG_VERSION) return null;

  const lightingPreset = Object.prototype.hasOwnProperty.call(LIGHTING_PRESETS, value.lightingPreset)
    ? value.lightingPreset
    : "afternoon";
  const defaults = LIGHTING_PRESETS[lightingPreset];
  const advanced = isPlainObject(value.advancedLighting) ? value.advancedLighting : {};

  return {
    wallColors: sanitizeWallColors(value.wallColors),
    wallFinish: WALL_FINISHES.has(value.wallFinish) ? value.wallFinish : "matte",
    floorFinish: FLOOR_FINISH_IDS.has(value.floorFinish) ? value.floorFinish : "default",
    furniture: sanitizeFurniture(value.furniture),
    ceilingVisible: typeof value.ceilingVisible === "boolean" ? value.ceilingVisible : true,
    lightingPreset,
    advancedLighting: {
      sunAzimuth: boundedNumber(advanced.sunAzimuth, 0, 360, defaults.sunAzimuth),
      sunElevation: boundedNumber(advanced.sunElevation, 10, 85, defaults.sunElevation),
      sunIntensity: boundedNumber(advanced.sunIntensity, 0.5, 5, defaults.sunIntensity),
      ambientIntensity: boundedNumber(advanced.ambientIntensity, 0.2, 2.5, defaults.ambientIntensity),
      sunColor: typeof advanced.sunColor === "string" && HEX_COLOR.test(advanced.sunColor)
        ? advanced.sunColor
        : defaults.sunColor,
    },
  };
}

export function encodeCustomizationConfig(config) {
  const payload = {
    version: SHARE_CONFIG_VERSION,
    wallColors: config.wallColors,
    wallFinish: config.wallFinish,
    floorFinish: config.floorFinish || "default",
    furniture: config.furniture,
    ceilingVisible: config.ceilingVisible,
    lightingPreset: config.lightingPreset,
    advancedLighting: {
      sunAzimuth: config.advancedLighting.sunAzimuth,
      sunElevation: config.advancedLighting.sunElevation,
      sunIntensity: config.advancedLighting.sunIntensity,
      ambientIntensity: config.advancedLighting.ambientIntensity,
      sunColor: config.advancedLighting.sunColor,
    },
  };
  const jsonBytes = strToU8(JSON.stringify(payload));
  const toBase64Url = (bytes) => {
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  };
  const plain = toBase64Url(jsonBytes);
  const compressed = `z${toBase64Url(compressSync(jsonBytes, { level: 9 }))}`;
  return compressed.length < plain.length ? compressed : plain;
}

function readSharedConfig() {
  if (typeof window === "undefined") return null;
  const encoded = new URLSearchParams(window.location.search).get("config");
  if (!encoded || encoded.length > 100000) return null;

  try {
    const isCompressed = encoded.startsWith("z");
    const configData = isCompressed ? encoded.slice(1) : encoded;
    const base64 = configData.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const json = isCompressed ? strFromU8(decompressSync(bytes)) : strFromU8(bytes);
    return sanitizeShareConfig(JSON.parse(json));
  } catch {
    return null;
  }
}

const CustomizationContext = createContext(null);

export function CustomizationProvider({ children, initialMode = "walkthrough" }) {
  const [sharedConfig] = useState(readSharedConfig);

  // Navigation / Camera mode: 'walkthrough' | 'orbit360' | 'orbit'
  const [mode, setMode] = useState(initialMode);

  // Active floating panel: 'walls' | 'furniture' | 'lighting' | null
  const [activePanel, setActivePanel] = useState(null);

  // Wall customization: mapping from wall mesh name -> { color, roughness, metalness, name }
  const [wallColors, setWallColors] = useState(() => sharedConfig?.wallColors || {});

  // Currently selected wall mesh name (e.g. 'backFace')
  const [selectedWall, setSelectedWall] = useState(null);

  // Wall finish: 'matte' | 'satin' | 'gloss'
  const [wallFinish, setWallFinish] = useState(() => sharedConfig?.wallFinish || "matte");
  const [floorFinish, setFloorFinish] = useState(() => sharedConfig?.floorFinish || "default");

  // Lighting state
  const [lightingPreset, setLightingPreset] = useState(() => sharedConfig?.lightingPreset || "afternoon");
  const [advancedLighting, setAdvancedLighting] = useState(() => sharedConfig?.advancedLighting || {
    sunElevation: 45,
    sunAzimuth: 45,
    sunIntensity: 3.0,
    ambientIntensity: 1.2,
    sunColor: "#FFFFFF",
  });

  // Furniture items list
  const [furniture, setFurniture] = useState(() => sharedConfig?.furniture || []);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState(null);

  // Reset confirmation modal state
  const [resetModalOpen, setResetModalOpen] = useState(false);

  // Ceiling visibility: true = visible (default), false = hidden
  const [ceilingVisible, setCeilingVisible] = useState(() => sharedConfig?.ceilingVisible ?? true);

  // Mode switching (Preserves all customizations!)
  const switchMode = useCallback((newMode) => {
    setMode(newMode);
  }, []);

  // Wall actions
  const selectWall = useCallback((wallName) => {
    setSelectedWall(wallName);
    if (wallName) {
      setSelectedFurnitureId(null);
      setActivePanel("walls");
    }
  }, []);

  const setWallColor = useCallback((wallName, colorData) => {
    setWallColors((prev) => {
      if (wallName === "all") {
        return { ...prev, __all__: colorData };
      }
      return {
        ...prev,
        [wallName]: colorData,
      };
    });
  }, []);

  const applyColorToAllWalls = useCallback((colorData) => {
    setWallColors({ __all__: colorData });
  }, []);

  // Lighting actions
  const changeLightingPreset = useCallback((presetId) => {
    if (LIGHTING_PRESETS[presetId]) {
      setLightingPreset(presetId);
      const preset = LIGHTING_PRESETS[presetId];
      setAdvancedLighting((prev) => ({
        ...prev,
        sunElevation: preset.sunElevation,
        sunAzimuth: preset.sunAzimuth,
        sunIntensity: preset.sunIntensity,
        ambientIntensity: preset.ambientIntensity,
        sunColor: preset.sunColor,
      }));
    }
  }, []);

  const updateAdvancedLighting = useCallback((updates) => {
    setAdvancedLighting((prev) => ({ ...prev, ...updates }));
  }, []);

  // Furniture actions
  const addFurniture = useCallback((type, customPos = null) => {
    const catalogItem = FURNITURE_CATALOG.find((item) => item.type === type) || FURNITURE_CATALOG[0];
    const newItemId = "furn_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);

    setFurniture((prev) => {
      const index = prev.length;
      // Deterministic layout offset inside the living area
      const defaultPosition = customPos || [
        1.2 + (index % 3) * 0.7 - 0.7,
        0,
        1.2 + Math.floor(index / 3) * 0.7 - 0.7,
      ];

      const newItem = {
        id: newItemId,
        type: catalogItem.type,
        name: catalogItem.name,
        position: defaultPosition,
        rotation: [0, 0, 0],
        scale: [...catalogItem.defaultScale],
        color: catalogItem.defaultColor,
      };

      return [...prev, newItem];
    });

    setSelectedFurnitureId(newItemId);
    setSelectedWall(null);
    setActivePanel("furniture");
    return newItemId;
  }, []);

  const selectFurniture = useCallback((id) => {
    setSelectedFurnitureId(id);
    if (id) {
      setSelectedWall(null);
      setActivePanel("furniture");
    }
  }, []);

  const updateFurniture = useCallback((id, updates) => {
    setFurniture((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          ...updates,
          position: updates.position ? [...updates.position] : item.position,
          rotation: updates.rotation ? [...updates.rotation] : item.rotation,
          scale: updates.scale ? [...updates.scale] : item.scale,
        };
      })
    );
  }, []);

  const removeFurniture = useCallback((id) => {
    setFurniture((prev) => prev.filter((item) => item.id !== id));
    setSelectedFurnitureId((prev) => (prev === id ? null : prev));
  }, []);

  // Reset customization (Does NOT reset mode)
  const resetCustomization = useCallback(() => {
    setWallColors({});
    setSelectedWall(null);
    setWallFinish("matte");
    setFloorFinish("default");
    setFurniture([]);
    setSelectedFurnitureId(null);
    setLightingPreset("afternoon");
    setAdvancedLighting({
      sunElevation: 45,
      sunAzimuth: 45,
      sunIntensity: 3.0,
      ambientIntensity: 1.2,
      sunColor: "#FFFFFF",
    });
    setActivePanel(null);
    setResetModalOpen(false);
    setCeilingVisible(true);
  }, []);

  // Active lighting configuration derived from preset + overrides
  const currentLighting = useMemo(() => {
    const base = LIGHTING_PRESETS[lightingPreset] || LIGHTING_PRESETS.afternoon;
    return {
      ...base,
      sunIntensity: advancedLighting.sunIntensity,
      ambientIntensity: advancedLighting.ambientIntensity,
      sunColor: advancedLighting.sunColor,
      sunElevation: advancedLighting.sunElevation,
      sunAzimuth: advancedLighting.sunAzimuth,
    };
  }, [lightingPreset, advancedLighting]);

  // Selected furniture item object
  const selectedFurniture = useMemo(() => {
    if (!selectedFurnitureId) return null;
    return furniture.find((f) => f.id === selectedFurnitureId) || null;
  }, [furniture, selectedFurnitureId]);

  const value = {
    // Mode
    mode,
    setMode: switchMode,

    // Active panel
    activePanel,
    setActivePanel,

    // Walls
    selectedWall,
    selectWall,
    wallColors,
    setWallColor,
    applyColorToAllWalls,
    wallFinish,
    setWallFinish,
    floorFinish,
    setFloorFinish,

    // Furniture
    furniture,
    selectedFurnitureId,
    selectedFurniture,
    addFurniture,
    selectFurniture,
    updateFurniture,
    removeFurniture,

    // Lighting
    lightingPreset,
    setLightingPreset: changeLightingPreset,
    advancedLighting,
    updateAdvancedLighting,
    currentLighting,

    // Reset Modal
    resetModalOpen,
    setResetModalOpen,
    resetCustomization,

    // Ceiling visibility
    ceilingVisible,
    setCeilingVisible,
  };

  return React.createElement(CustomizationContext.Provider, { value }, children);
}

export function useCustomization() {
  const context = useContext(CustomizationContext);
  if (!context) {
    throw new Error("useCustomization must be used within a CustomizationProvider");
  }
  return context;
}
