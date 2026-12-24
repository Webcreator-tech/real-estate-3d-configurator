import React, { useEffect, useMemo } from "react";
import * as THREE from "three";

function Box({ at, size, mat, rotation }) {
  return <mesh position={at} rotation={rotation} material={mat} castShadow receiveShadow>
    <boxGeometry args={size} />
  </mesh>;
}

function Round({ at, top, bottom = top, height, mat, rotation }) {
  return <mesh position={at} rotation={rotation} material={mat} castShadow receiveShadow>
    <cylinderGeometry args={[top, bottom, height, 24]} />
  </mesh>;
}

function Legs({ xs, zs, height, mat }) {
  return xs.flatMap((x) => zs.map((z) =>
    <Box key={`${x},${z}`} at={[x, height / 2, z]} size={[0.045, height, 0.045]} mat={mat} />));
}

function LampShade({ at, radius, mat }) {
  return <Round at={at} top={radius * 0.7} bottom={radius} height={radius * 1.15} mat={mat} />;
}

// Small, self-contained models share a set of materials per item. Their local
// origin is the centre of the footprint at floor level, as for the base items.
export default function ExtendedFurniture({ type, color, options }) {
  const on = options?.powerOn !== false;
  const m = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ color, roughness: 0.65 }),
    wood: new THREE.MeshStandardMaterial({ color: "#78543b", roughness: 0.5 }),
    metal: new THREE.MeshStandardMaterial({ color: "#38383a", metalness: 0.55, roughness: 0.32 }),
    trim: new THREE.MeshStandardMaterial({ color: "#c3a477", metalness: 0.62, roughness: 0.3 }),
    dark: new THREE.MeshStandardMaterial({ color: "#24282c", roughness: 0.45 }),
    glass: new THREE.MeshStandardMaterial({ color: on ? "#254351" : "#171e23", roughness: 0.22,
      metalness: 0.12, emissive: on ? "#173746" : "#000000", emissiveIntensity: 0.32 }),
    shade: new THREE.MeshStandardMaterial({ color: "#f1d8af", roughness: 0.85,
      emissive: on ? "#ffb65e" : "#000000", emissiveIntensity: 0.45 }),
    stone: new THREE.MeshStandardMaterial({ color: "#d5c9b7", roughness: 0.38 }),
    linen: new THREE.MeshStandardMaterial({ color: "#e3d6c1", roughness: 0.95 }),
  }), [color, on]);
  useEffect(() => () => Object.values(m).forEach((material) => material.dispose()), [m]);

  const front = [Math.PI / 2, 0, 0];
  switch (type) {
    case "sectional_sofa":
      return <group>
        <Box at={[0, 0.23, -0.28]} size={[2.5, 0.3, 0.9]} mat={m.body} />
        <Box at={[0.83, 0.23, 0.48]} size={[0.84, 0.3, 0.55]} mat={m.body} />
        <Box at={[0, 0.59, -0.65]} size={[2.5, 0.52, 0.2]} mat={m.body} />
        {[-0.82, 0, 0.82].map((x) => <Box key={x} at={[x, 0.43, -0.22]} size={[0.76, 0.15, 0.7]} mat={m.body} />)}
        <Box at={[0.83, 0.43, 0.48]} size={[0.76, 0.15, 0.52]} mat={m.body} />
        {[-1.17, 1.17].map((x) => <Box key={x} at={[x, 0.44, -0.28]} size={[0.16, 0.36, 0.9]} mat={m.body} />)}
        <Legs xs={[-1.05, 1.05]} zs={[-0.55, 0.08]} height={0.12} mat={m.wood} />
      </group>;
    case "side_table":
      return <group>
        <Round at={[0, 0.49, 0]} top={0.25} height={0.06} mat={m.body} />
        <Round at={[0, 0.25, 0]} top={0.045} bottom={0.065} height={0.45} mat={m.metal} />
        <Round at={[0, 0.025, 0]} top={0.18} height={0.05} mat={m.metal} />
      </group>;
    case "media_console":
      return <group>
        <Box at={[0, 0.31, 0]} size={[1.65, 0.4, 0.45]} mat={m.body} />
        <Legs xs={[-0.68, 0.68]} zs={[-0.16, 0.16]} height={0.14} mat={m.metal} />
        {[-0.55, 0, 0.55].map((x) => <group key={x}>
          <Box at={[x, 0.31, 0.229]} size={[0.53, 0.36, 0.018]} mat={m.body} />
          <Box at={[x, 0.43, 0.245]} size={[0.15, 0.018, 0.02]} mat={m.trim} />
        </group>)}
      </group>;
    case "television":
      return <group>
        <Box at={[0, 0.25, 0]} size={[1.35, 0.4, 0.45]} mat={m.wood} />
        <Legs xs={[-0.54, 0.54]} zs={[-0.16, 0.16]} height={0.08} mat={m.metal} />
        <Box at={[0, 0.52, 0]} size={[0.48, 0.05, 0.28]} mat={m.metal} />
        <Box at={[0, 0.65, 0]} size={[0.1, 0.24, 0.08]} mat={m.metal} />
        <Box at={[0, 1.05, 0]} size={[1.35, 0.8, 0.065]} mat={m.body} />
        <Box at={[0, 1.05, 0.036]} size={[1.29, 0.74, 0.012]} mat={m.glass} />
      </group>;
    case "speaker":
      return <group>
        <Box at={[0, 0.45, 0]} size={[0.3, 0.9, 0.3]} mat={m.body} />
        {[0.28, 0.59, 0.76].map((y, i) => <Round key={y} at={[0, y, 0.15]}
          top={i === 2 ? 0.045 : 0.105} height={0.018} mat={m.dark} rotation={front} />)}
        <Box at={[0, 0.1, 0.152]} size={[0.035, 0.012, 0.01]} mat={m.glass} />
      </group>;
    case "floor_lamp":
      return <group>
        <Round at={[-0.15, 0.035, 0]} top={0.23} height={0.07} mat={m.metal} />
        <Box at={[-0.15, 0.95, 0]} size={[0.035, 1.85, 0.035]} mat={m.body} />
        <Box at={[0.03, 1.82, 0]} size={[0.4, 0.035, 0.035]} mat={m.body} />
        <LampShade at={[0.17, 1.62, 0]} radius={0.22} mat={m.shade} />
        {on && <pointLight position={[0.17, 1.48, 0]} color="#ffd098" intensity={1.2} distance={2.4} decay={2} />}
      </group>;
    case "bookshelf":
    case "utility_shelf":
      return <group>
        {[-1, 1].map((side) => <Box key={side} at={[side * (type === "bookshelf" ? 0.5 : 0.45), type === "bookshelf" ? 0.9 : 0.825, 0]}
          size={[0.05, type === "bookshelf" ? 1.8 : 1.65, 0.35]} mat={m.body} />)}
        {[0.05, 0.48, 0.92, 1.36, type === "bookshelf" ? 1.77 : 1.62].map((y) =>
          <Box key={y} at={[0, y, 0]} size={[type === "bookshelf" ? 1.05 : 0.95, 0.055, 0.35]} mat={m.body} />)}
        {type === "bookshelf" && [0.08, 0.51, 0.95].flatMap((y, row) =>
          [-0.36, -0.26, -0.15, 0.02, 0.12].map((x, i) =>
            <Box key={`${row}-${i}`} at={[x, y + 0.14, 0.025]} size={[0.075, 0.27, 0.23]}
              mat={[m.linen, m.wood, m.stone][(row + i) % 3]} />))}
      </group>;
    case "rug":
      return <group>
        <Box at={[0, 0.009, 0]} size={[1.7, 0.018, 1.25]} mat={m.body} />
        {[-0.55, -0.5, 0.5, 0.55].map((z) => <Box key={z} at={[0, 0.019, z]} size={[1.62, 0.002, 0.015]} mat={m.linen} />)}
      </group>;
    case "nightstand":
    case "dresser":
    case "wardrobe": {
      const [width, height, depth] = type === "nightstand" ? [0.48, 0.55, 0.42]
        : type === "dresser" ? [1.05, 0.85, 0.42] : [1.65, 1.95, 0.55];
      const wardrobe = type === "wardrobe";
      const count = wardrobe ? 2 : type === "dresser" ? 3 : 1;
      return <group>
        <Box at={[0, height / 2, 0]} size={[width, height - 0.04, depth]} mat={m.body} />
        {Array.from({ length: count }, (_, i) => {
          const x = wardrobe ? (i - 0.5) * width / 2 : 0;
          const y = wardrobe ? height / 2 : 0.04 + (i + 0.5) * (height - 0.08) / count;
          return <group key={i}>
            <Box at={[x, y, depth / 2 + 0.008]} size={[wardrobe ? width / 2 - 0.02 : width - 0.035,
              wardrobe ? height - 0.07 : (height - 0.08) / count - 0.018, 0.018]} mat={m.body} />
            <Box at={[wardrobe ? (i ? 0.07 : -0.07) : 0, wardrobe ? height * 0.52 : y,
              depth / 2 + 0.025]} size={wardrobe ? [0.02, 0.28, 0.025] : [width * 0.25, 0.022, 0.025]} mat={m.trim} />
          </group>;
        })}
      </group>;
    }
    case "desk":
      return <group>
        <Box at={[0, 0.72, 0]} size={[1.15, 0.08, 0.55]} mat={m.body} />
        <Legs xs={[-0.48, 0.48]} zs={[-0.21, 0.21]} height={0.69} mat={m.metal} />
        <Box at={[0, 0.61, -0.21]} size={[1.02, 0.15, 0.05]} mat={m.body} />
      </group>;
    case "bedside_lamp":
      return <group>
        <Box at={[0, 0.27, 0]} size={[0.45, 0.54, 0.42]} mat={m.wood} />
        <Box at={[0, 0.4, 0.215]} size={[0.15, 0.025, 0.025]} mat={m.trim} />
        <Round at={[0, 0.56, 0]} top={0.14} height={0.04} mat={m.body} />
        <Round at={[0, 0.77, 0]} top={0.023} height={0.4} mat={m.trim} />
        <LampShade at={[0, 1.07, 0]} radius={0.17} mat={m.shade} />
        {on && <pointLight position={[0, 1.03, 0]} color="#ffd098" intensity={0.7} distance={1.6} decay={2} />}
      </group>;
    case "dining_chair":
      return <group>
        <Legs xs={[-0.18, 0.18]} zs={[-0.18, 0.18]} height={0.43} mat={m.wood} />
        <Box at={[0, 0.45, 0]} size={[0.46, 0.08, 0.46]} mat={m.body} />
        <Box at={[0, 0.71, -0.19]} size={[0.46, 0.48, 0.08]} mat={m.body} />
      </group>;
    case "kitchen_counter":
      return <group>
        <Box at={[0, 0.42, 0]} size={[1.5, 0.8, 0.57]} mat={m.body} />
        <Box at={[0, 0.86, 0]} size={[1.5, 0.08, 0.6]} mat={m.stone} />
        {[-0.5, 0, 0.5].map((x) => <group key={x}>
          <Box at={[x, 0.43, 0.29]} size={[0.48, 0.72, 0.018]} mat={m.body} />
          <Box at={[x, 0.71, 0.31]} size={[0.18, 0.02, 0.025]} mat={m.trim} />
        </group>)}
      </group>;
    case "bathroom_vanity":
      return <group>
        <Box at={[0, 0.36, 0]} size={[0.9, 0.7, 0.46]} mat={m.body} />
        <Box at={[0, 0.72, 0]} size={[0.9, 0.06, 0.48]} mat={m.stone} />
        {[-0.22, 0.22].map((x) => <group key={x}>
          <Box at={[x, 0.36, 0.235]} size={[0.43, 0.62, 0.02]} mat={m.body} />
          <Box at={[x, 0.6, 0.252]} size={[0.17, 0.02, 0.025]} mat={m.trim} />
        </group>)}
        <group position={[0, 0.77, 0.035]} scale={[1, 1, 0.63]}>
          <Round at={[0, 0, 0]} top={0.26} bottom={0.2} height={0.07} mat={m.linen} />
          <Round at={[0, 0.037, 0]} top={0.2} height={0.008} mat={m.stone} />
        </group>
        <Round at={[0, 0.89, -0.18]} top={0.022} height={0.26} mat={m.trim} />
        <Box at={[0, 1.005, -0.13]} size={[0.035, 0.035, 0.13]} mat={m.trim} />
      </group>;
    case "refrigerator":
      return <group>
        <Box at={[0, 0.925, 0]} size={[0.65, 1.85, 0.65]} mat={m.body} />
        {[0.65, 1.55].map((y, i) => <group key={y}>
          <Box at={[0, y, 0.326]} size={[0.61, i ? 0.54 : 1.19, 0.025]} mat={m.body} />
          <Box at={[0.24, y, 0.35]} size={[0.025, i ? 0.25 : 0.42, 0.035]} mat={m.metal} />
        </group>)}
      </group>;
    case "range":
    case "dishwasher":
    case "washing_machine": {
      const washer = type === "washing_machine";
      const range = type === "range";
      const height = range ? 0.9 : washer ? 0.88 : 0.86;
      return <group>
        <Box at={[0, height / 2, 0]} size={[0.6, height, 0.6]} mat={m.body} />
        <Box at={[0, height - 0.11, 0.305]} size={[0.56, 0.12, 0.025]} mat={m.metal} />
        <Box at={[0.19, height - 0.11, 0.322]} size={[0.055, 0.025, 0.01]} mat={m.glass} />
        {washer ? <group>
          <Round at={[0, 0.4, 0.31]} top={0.22} height={0.035} mat={m.metal} rotation={front} />
          <Round at={[0, 0.4, 0.335]} top={0.17} height={0.018} mat={m.glass} rotation={front} />
        </group> : <group>
          {range && <Box at={[0, 0.4, 0.306]} size={[0.49, 0.38, 0.025]} mat={m.glass} />}
          <Box at={[0, height - 0.22, 0.33]} size={[0.42, 0.025, 0.035]} mat={m.trim} />
        </group>}
        {range && [-0.16, 0.16].flatMap((x) => [-0.15, 0.15].map((z) =>
          <Round key={`${x},${z}`} at={[x, height + 0.008, z]} top={0.085} height={0.018} mat={m.dark} />))}
      </group>;
    }
    default:
      return null;
  }
}
