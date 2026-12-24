import React, { useMemo, useEffect, useRef, useState, useLayoutEffect, useCallback } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { useCustomization } from "../../state/customization";
import { getFloorMaterialTextures } from "./floorMaterials";
import ExtendedFurniture from "./ExtendedFurniture";
import { TAP_THRESHOLD } from "../Walkthrough/mobileInput";
import { clickArbiter } from "../../utils/clickArbiter";
import { getModelBounds, getWallGeometry, isFurniturePlacementClear, resolveFurnitureMove } from "./topViewPlacement";

const ORIGINAL_FURNITURE = new Set(["sofa", "dining_table", "bed", "coffee_table", "armchair", "indoor_plant"]);

function TopViewFootprint({ bounds, blocked }) {
  const width = bounds.max.x - bounds.min.x;
  const depth = bounds.max.z - bounds.min.z;
  const x = (bounds.min.x + bounds.max.x) / 2;
  const z = (bounds.min.z + bounds.max.z) / 2;
  const color = blocked ? "#ff796d" : "#42d3ff";
  return (
    <group position={[x, 0.035, z]}>
      {[[0, -depth / 2, width, 0.025], [0, depth / 2, width, 0.025],
        [-width / 2, 0, 0.025, depth], [width / 2, 0, 0.025, depth]].map(([dx, dz, w, d], i) => (
        <mesh key={i} position={[dx, 0, dz]} renderOrder={10} raycast={() => null}>
          <boxGeometry args={[w, 0.008, d]} />
          <meshBasicMaterial color={color} depthTest={false} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Procedural 3D Furniture Items
 * Provides clean, lightweight, realistic placeholders until custom GLTF assets are supplied.
 */
function FurnitureItem({ item, isSelected, onSelect, onActivity, topView, registerBounds, resolveMove, onMove, onDragChange }) {
  const { gl } = useThree();
  const { position, rotation, scale, color, type } = item;

  const pointerStart = useRef({ x: 0, y: 0 });
  const dragged = useRef(false);
  const groupRef = useRef(null);
  const modelRef = useRef(null);
  const drag = useRef(null);
  const [bounds, setBounds] = useState(null);
  const [blocked, setBlocked] = useState(false);

  useLayoutEffect(() => {
    if (!topView) return undefined;
    const next = getModelBounds(modelRef.current);
    setBounds(next);
    registerBounds(item.id, next);
    return () => registerBounds(item.id, null);
  }, [topView, item.id, type, registerBounds]);

  const finishDrag = useCallback(() => {
    const current = drag.current;
    if (!current) return;
    drag.current = null;
    onDragChange(false);
    if (current.moved) onMove(item.id, { position: current.last });
    setBlocked(false);
  }, [item.id, onMove, onDragChange]);

  useLayoutEffect(() => {
    if (!topView) return undefined;
    const canvas = gl.domElement;
    const cancel = (event) => {
      if (drag.current?.pointerId === event.pointerId) finishDrag();
    };
    const blur = () => {
      const id = drag.current?.pointerId;
      if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      finishDrag();
    };
    canvas.addEventListener("pointercancel", cancel);
    canvas.addEventListener("lostpointercapture", cancel);
    window.addEventListener("blur", blur);
    return () => {
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("lostpointercapture", cancel);
      window.removeEventListener("blur", blur);
    };
  }, [topView, gl, finishDrag]);

  useLayoutEffect(() => {
    if (!topView) return undefined;
    return () => {
      const pointerId = drag.current?.pointerId;
      if (pointerId !== undefined && gl.domElement.hasPointerCapture(pointerId)) gl.domElement.releasePointerCapture(pointerId);
      if (drag.current?.moved) onMove(item.id, { position: drag.current.last });
      drag.current = null;
      onDragChange(false);
    };
  }, [topView, gl, item.id, onMove, onDragChange]);

  const handlePointerDown = (e) => {
    if (topView && e.button !== 0) return;
    e.stopPropagation();
    onActivity?.();

    if (topView) {
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -item.position[1]);
      const hit = e.ray.intersectPlane(plane, new THREE.Vector3());
      if (!hit) return;
      drag.current = {
        plane, pointerId: e.pointerId, moved: false, last: [...item.position],
        startX: e.clientX, startY: e.clientY,
        offsetX: item.position[0] - hit.x, offsetZ: item.position[2] - hit.z,
      };
      e.target.setPointerCapture(e.pointerId);
      onDragChange(true);
      onSelect(item.id);
      return;
    }

    pointerStart.current = {
      x: e.clientX,
      y: e.clientY,
    };

    dragged.current = false;
  };

  const handlePointerMove = (e) => {
    if (topView) {
      const current = drag.current;
      if (!current || current.pointerId !== e.pointerId) return;
      e.stopPropagation();
      onActivity?.();
      if (!current.moved && Math.hypot(e.clientX - current.startX, e.clientY - current.startY) < TAP_THRESHOLD) return;
      const hit = e.ray.intersectPlane(current.plane, new THREE.Vector3());
      if (!hit) return;
      current.moved = true;
      const desired = [hit.x + current.offsetX, item.position[1], hit.z + current.offsetZ];
      const next = resolveMove({ ...item, position: current.last }, desired);
      current.last = next;
      groupRef.current?.position.set(...next);
      setBlocked(Math.hypot(next[0] - desired[0], next[2] - desired[2]) > 0.04);
      return;
    }
    const dx = e.clientX - pointerStart.current.x;
    const dy = e.clientY - pointerStart.current.y;

    if (Math.hypot(dx, dy) > TAP_THRESHOLD) {
      dragged.current = true;
    }
  };

  const handleClick = (e) => {
    e.stopPropagation();
    onActivity?.();
    if (topView) return;

    // A camera-look drag must never select furniture.
    if (dragged.current) return;

    // Defer selection so a quick double-click can cancel it via the arbiter.
    clickArbiter.scheduleWallSelection(() => onSelect(item.id));
  };

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={rotation}
      scale={scale}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={topView ? (e) => {
        if (!drag.current || drag.current.pointerId !== e.pointerId) return;
        e.stopPropagation();
        onActivity?.();
        finishDrag();
        if (e.target.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
      } : undefined}
      onClick={handleClick}
    >
      {/* Selection Highlight Ring */}
      {isSelected && topView && bounds && <TopViewFootprint bounds={bounds} blocked={blocked} />}
      {isSelected && !topView && (
        <mesh
          position={[0, 0.02, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.9, 1.05, 32]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.8}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      <group ref={modelRef}>
      {!ORIGINAL_FURNITURE.has(type) && <ExtendedFurniture type={type} color={color} options={item.options} />}
      {type === "sofa" && (
        <group>
          <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.0, 0.35, 0.85]} />
            <meshStandardMaterial color={color} roughness={0.7} />
          </mesh>

          <mesh position={[-0.48, 0.45, 0.05]} castShadow receiveShadow>
            <boxGeometry args={[0.9, 0.15, 0.7]} />
            <meshStandardMaterial color={color} roughness={0.8} />
          </mesh>

          <mesh position={[0.48, 0.45, 0.05]} castShadow receiveShadow>
            <boxGeometry args={[0.9, 0.15, 0.7]} />
            <meshStandardMaterial color={color} roughness={0.8} />
          </mesh>

          <mesh position={[0, 0.65, -0.35]} castShadow receiveShadow>
            <boxGeometry args={[2.0, 0.55, 0.2]} />
            <meshStandardMaterial color={color} roughness={0.75} />
          </mesh>

          <mesh position={[-0.95, 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.2, 0.4, 0.85]} />
            <meshStandardMaterial color={color} roughness={0.7} />
          </mesh>

          <mesh position={[0.95, 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.2, 0.4, 0.85]} />
            <meshStandardMaterial color={color} roughness={0.7} />
          </mesh>

          {[-0.85, 0.85].map((x) =>
            [-0.3, 0.3].map((z) => (
              <mesh
                key={`leg_${x}_${z}`}
                position={[x, 0.05, z]}
                castShadow
              >
                <cylinderGeometry args={[0.03, 0.02, 0.1, 16]} />
                <meshStandardMaterial
                  color="#4A3728"
                  roughness={0.5}
                />
              </mesh>
            ))
          )}
        </group>
      )}

      {type === "dining_table" && (
        <group>
          <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.7, 0.05, 0.95]} />
            <meshStandardMaterial
              color={color}
              roughness={0.4}
            />
          </mesh>

          {[-0.75, 0.75].map((x) =>
            [-0.4, 0.4].map((z) => (
              <mesh
                key={`tbl_leg_${x}_${z}`}
                position={[x, 0.35, z]}
                castShadow
              >
                <cylinderGeometry
                  args={[0.03, 0.025, 0.7, 16]}
                />
                <meshStandardMaterial
                  color="#1a1a1a"
                  roughness={0.3}
                  metalness={0.2}
                />
              </mesh>
            ))
          )}

          {[-0.45, 0.45].map((x) => (
            <group
              key={`chair_front_${x}`}
              position={[x, 0, 0.65]}
            >
              <mesh
                position={[0, 0.45, 0]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[0.42, 0.04, 0.42]} />
                <meshStandardMaterial
                  color={color}
                  roughness={0.7}
                />
              </mesh>

              <mesh
                position={[0, 0.75, 0.18]}
                castShadow
              >
                <boxGeometry args={[0.42, 0.55, 0.04]} />
                <meshStandardMaterial
                  color={color}
                  roughness={0.7}
                />
              </mesh>

              {[-0.18, 0.18].map((cx) =>
                [-0.18, 0.18].map((cz) => (
                  <mesh
                    key={`chair_leg_${cx}_${cz}`}
                    position={[cx, 0.22, cz]}
                    castShadow
                  >
                    <cylinderGeometry
                      args={[0.015, 0.012, 0.44, 12]}
                    />
                    <meshStandardMaterial
                      color="#1a1a1a"
                      roughness={0.4}
                    />
                  </mesh>
                ))
              )}
            </group>
          ))}

          {[-0.45, 0.45].map((x) => (
            <group
              key={`chair_back_${x}`}
              position={[x, 0, -0.65]}
              rotation={[0, Math.PI, 0]}
            >
              <mesh
                position={[0, 0.45, 0]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[0.42, 0.04, 0.42]} />
                <meshStandardMaterial
                  color={color}
                  roughness={0.7}
                />
              </mesh>

              <mesh
                position={[0, 0.75, 0.18]}
                castShadow
              >
                <boxGeometry args={[0.42, 0.55, 0.04]} />
                <meshStandardMaterial
                  color={color}
                  roughness={0.7}
                />
              </mesh>

              {[-0.18, 0.18].map((cx) =>
                [-0.18, 0.18].map((cz) => (
                  <mesh
                    key={`chair_leg_b_${cx}_${cz}`}
                    position={[cx, 0.22, cz]}
                    castShadow
                  >
                    <cylinderGeometry
                      args={[0.015, 0.012, 0.44, 12]}
                    />
                    <meshStandardMaterial
                      color="#1a1a1a"
                      roughness={0.4}
                    />
                  </mesh>
                ))
              )}
            </group>
          ))}
        </group>
      )}

      {type === "bed" && (
        <group>
          <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.9, 0.25, 2.1]} />
            <meshStandardMaterial
              color="#2d2d2d"
              roughness={0.5}
            />
          </mesh>

          <mesh position={[0, 0.42, 0.05]} castShadow receiveShadow>
            <boxGeometry args={[1.75, 0.26, 1.95]} />
            <meshStandardMaterial
              color={color}
              roughness={0.8}
            />
          </mesh>

          <mesh position={[0, 0.75, -1.0]} castShadow>
            <boxGeometry args={[1.9, 0.9, 0.12]} />
            <meshStandardMaterial
              color="#2d2d2d"
              roughness={0.6}
            />
          </mesh>

          {[-0.45, 0.45].map((x) => (
            <mesh
              key={`pillow_${x}`}
              position={[x, 0.58, -0.65]}
              rotation={[-0.2, 0, 0]}
              castShadow
            >
              <boxGeometry args={[0.6, 0.12, 0.4]} />
              <meshStandardMaterial
                color="#ffffff"
                roughness={0.9}
              />
            </mesh>
          ))}

          <mesh
            position={[0, 0.56, 0.25]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[1.78, 0.05, 1.4]} />
            <meshStandardMaterial
              color="#4A5568"
              roughness={0.7}
            />
          </mesh>
        </group>
      )}

      {type === "coffee_table" && (
        <group>
          <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.45, 0.45, 0.04, 32]} />
            <meshStandardMaterial
              color={color}
              roughness={0.3}
              metalness={0.1}
            />
          </mesh>

          {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map(
            (angle, idx) => {
              const legX = Math.sin(angle) * 0.35;
              const legZ = Math.cos(angle) * 0.35;

              return (
                <mesh
                  key={`ctl_${idx}`}
                  position={[legX, 0.18, legZ]}
                  castShadow
                >
                  <cylinderGeometry
                    args={[0.018, 0.014, 0.36, 16]}
                  />
                  <meshStandardMaterial
                    color="#1a1a1a"
                    roughness={0.4}
                    metalness={0.2}
                  />
                </mesh>
              );
            }
          )}
        </group>
      )}

      {type === "armchair" && (
        <group>
          <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.75, 0.25, 0.75]} />
            <meshStandardMaterial
              color={color}
              roughness={0.75}
            />
          </mesh>

          <mesh position={[0, 0.65, -0.3]} castShadow>
            <boxGeometry args={[0.75, 0.45, 0.15]} />
            <meshStandardMaterial
              color={color}
              roughness={0.75}
            />
          </mesh>

          {[-0.35, 0.35].map((x) => (
            <mesh
              key={`arm_${x}`}
              position={[x, 0.5, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.12, 0.32, 0.7]} />
              <meshStandardMaterial
                color={color}
                roughness={0.75}
              />
            </mesh>
          ))}

          {[-0.28, 0.28].map((x) =>
            [-0.28, 0.28].map((z) => (
              <mesh
                key={`ac_leg_${x}_${z}`}
                position={[x, 0.1, z]}
                castShadow
              >
                <cylinderGeometry
                  args={[0.02, 0.015, 0.2, 16]}
                />
                <meshStandardMaterial
                  color="#332211"
                  roughness={0.5}
                />
              </mesh>
            ))
          )}
        </group>
      )}

      {type === "indoor_plant" && (
        <group>
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <cylinderGeometry
              args={[0.22, 0.16, 0.44, 24]}
            />
            <meshStandardMaterial
              color="#E2E8F0"
              roughness={0.4}
            />
          </mesh>

          <mesh position={[0, 0.43, 0]}>
            <cylinderGeometry
              args={[0.2, 0.2, 0.03, 24]}
            />
            <meshStandardMaterial
              color="#2d1e18"
              roughness={0.9}
            />
          </mesh>

          {[0, 1, 2, 3, 4].map((i) => {
            const leafAngle =
              (i * Math.PI * 2) / 5;

            const lx =
              Math.sin(leafAngle) * 0.25;

            const lz =
              Math.cos(leafAngle) * 0.25;

            return (
              <group
                key={`plant_leaf_${i}`}
                position={[0, 0.44, 0]}
                rotation={[0.2, leafAngle, 0]}
              >
                <mesh
                  position={[
                    lx,
                    0.35 + i * 0.08,
                    lz,
                  ]}
                  rotation={[0.3, 0, 0.2]}
                  castShadow
                >
                  <sphereGeometry
                    args={[0.16, 16, 16]}
                  />
                  <meshStandardMaterial
                    color={color}
                    roughness={0.6}
                  />
                </mesh>
              </group>
            );
          })}
        </group>
      )}
      </group>
    </group>
  );
}

/**
 * Flat Component
 *
 * Loads /models/flat.glb, prepares individual wall materials,
 * and applies shared customization.
 */
export default function Flat({ topView = false, placementRef }) {
  const { scene } = useGLTF("/models/flat.glb");
  const { gl } = useThree();

  const {
    wallColors,
    selectedWall,
    selectWall,
    wallFinish,
    floorFinish,
    furniture,
    selectedFurnitureId,
    selectFurniture,
    updateFurniture,
    ceilingVisible,
  } = useCustomization();
  const pendingMaterialDisposal = useRef(null);

  // Clone scene once to avoid mutating cached GLTF.
  const { clonedScene, originalMaterials } = useMemo(() => {
    const clone = scene.clone(true);
    const origMap = new Map();

    clone.traverse((child) => {
      if (!child.isMesh) return;

      child.castShadow = true;
      // The interior slab's thin GLB geometry causes shadow-map streaking
      // across the finish. Keep it a shadow caster, but don't project shadows
      // onto its own surface.
      child.receiveShadow = child.name !== "Floor_Main";

      if (child.material) {
        origMap.set(
          child.name,
          child.material.clone()
        );

        child.material =
          child.material.clone();
      }

      const isWall =
        child.name.startsWith("backFace") ||
        child.name.startsWith("frontFace") ||
        child.name.startsWith("soul") ||
        child.name
          .toLowerCase()
          .includes("wall");

      child.userData.isWall = isWall;
    });

    return {
      clonedScene: clone,
      originalMaterials: origMap,
    };
  }, [scene]);

  const modelBounds = useRef(new Map());
  const furnitureDragRef = useRef(false);
  const onDragChange = useCallback((dragging) => { furnitureDragRef.current = dragging; }, []);
  const wallGeometry = useMemo(() => topView ? getWallGeometry(clonedScene) : null, [topView, clonedScene]);
  const registerBounds = useCallback((id, bounds) => {
    if (bounds) modelBounds.current.set(id, bounds);
    else modelBounds.current.delete(id);
  }, []);
  const resolveMove = useCallback((item, desired) => (
    resolveFurnitureMove(item, desired, modelBounds.current.get(item.id), wallGeometry)
  ), [wallGeometry]);

  useLayoutEffect(() => {
    if (!placementRef || !topView) return undefined;
    placementRef.current = {
      resolveMove,
      canPlace: (item) => isFurniturePlacementClear(item, modelBounds.current.get(item.id), wallGeometry),
    };
    return () => { placementRef.current = null; };
  }, [placementRef, topView, resolveMove, wallGeometry]);

  // Safely dispose cloned materials when clonedScene is discarded or component unmounts.
  // Never disposes shared GLTF assets cached by useGLTF / Drei.
  useEffect(() => {
    if (pendingMaterialDisposal.current !== null) {
      clearTimeout(pendingMaterialDisposal.current);
      pendingMaterialDisposal.current = null;
    }

    return () => {
      // StrictMode replays effect cleanup/setup once on mount. Defer disposal
      // so that replay can cancel it before the still-mounted scene is reused.
      pendingMaterialDisposal.current = setTimeout(() => {
        clonedScene.traverse((child) => {
          if (child.isMesh && child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach((material) => material.dispose());
            } else {
              child.material.dispose();
            }
          }
        });
        originalMaterials.forEach((material) => {
          if (Array.isArray(material)) {
            material.forEach((entry) => entry.dispose());
          } else {
            material.dispose();
          }
        });
        originalMaterials.clear();
        pendingMaterialDisposal.current = null;
      }, 0);
    };
  }, [clonedScene, originalMaterials]);

  // Apply wall customization.
  useEffect(() => {
    clonedScene.traverse((child) => {
      if (
        !child.isMesh ||
        !child.userData.isWall ||
        !child.material
      ) {
        return;
      }

      const customColor =
        wallColors[child.name] ||
        wallColors.__all__;

      const originalMat =
        originalMaterials.get(child.name);

      if (customColor) {
        child.material.color.set(
          customColor.hex ||
            customColor.color ||
            "#ffffff"
        );

        if (wallFinish === "gloss") {
          child.material.roughness = 0.25;
          child.material.metalness = 0.1;
        } else if (wallFinish === "satin") {
          child.material.roughness = 0.55;
          child.material.metalness = 0.05;
        } else {
          child.material.roughness =
            customColor.roughness ?? 0.85;

          child.material.metalness =
            customColor.metalness ?? 0.0;
        }
      } else if (originalMat) {
        child.material.color.copy(
          originalMat.color
        );

        child.material.roughness =
          originalMat.roughness;

        child.material.metalness =
          originalMat.metalness;
      }

      // Keep emissive clean and black - do NOT contaminate wall paint with emissive!
      child.material.emissive.set(0x000000);
      child.material.emissiveIntensity = 0;

      // Polygon offset for the selected wall to prevent z-fighting with the outline overlay
      if (selectedWall === child.name) {
        child.material.polygonOffset = true;
        child.material.polygonOffsetFactor = 1;
        child.material.polygonOffsetUnits = 1;
      } else {
        child.material.polygonOffset = false;
        child.material.polygonOffsetFactor = 0;
        child.material.polygonOffsetUnits = 0;
      }

      child.material.needsUpdate = true;
    });
  }, [
    clonedScene,
    originalMaterials,
    wallColors,
    selectedWall,
    wallFinish,
  ]);

  // Apply procedural flooring only to the interior Floor_Main mesh.
  useEffect(() => {
    const floorMesh = clonedScene.getObjectByName("Floor_Main");
    const originalMaterial = originalMaterials.get("Floor_Main");
    if (!floorMesh?.isMesh || !originalMaterial || !floorMesh.material) return;

    const selectedMaterial = originalMaterial.clone();
    const maps = floorFinish === "default" ? null : getFloorMaterialTextures(floorFinish);

    if (maps) {
      selectedMaterial.map = maps.color;
      selectedMaterial.roughnessMap = maps.roughness;
      selectedMaterial.bumpMap = maps.bump;
      selectedMaterial.color.set("#ffffff");
      selectedMaterial.roughness = 1;
      selectedMaterial.metalness = 0;
      // Keep the procedural relief subtle so it reads as a floor finish
      // instead of producing long, distorted highlight streaks at close range.
      selectedMaterial.bumpScale = maps.bumpScale * 0.12;
    }

    if (maps) {
      selectedMaterial.envMapIntensity = Math.min(maps.environmentIntensity, 0.22);
    } else {
      selectedMaterial.roughness = Math.max(selectedMaterial.roughness ?? 0, 0.85);
      selectedMaterial.metalness = 0;
      selectedMaterial.envMapIntensity = 0.08;
    }

    const previousMaterial = floorMesh.material;
    floorMesh.material = selectedMaterial;
    if (Array.isArray(previousMaterial)) previousMaterial.forEach((material) => material.dispose());
    else previousMaterial.dispose();
  }, [floorFinish, clonedScene, originalMaterials]);

  // Separate wall selection outline indicator (EdgesGeometry + LineSegments)
  // Keeps wall paint completely unaltered while clearly indicating selection.
  useEffect(() => {
    if (!selectedWall || !clonedScene) return;

    let targetMesh = null;
    clonedScene.traverse((child) => {
      if (child.isMesh && child.name === selectedWall) {
        targetMesh = child;
      }
    });

    if (!targetMesh || !targetMesh.geometry) return;

    // Create edge geometry from target mesh geometry (crease angle 24 deg)
    const edgesGeometry = new THREE.EdgesGeometry(targetMesh.geometry, 24);
    const lineMaterial = new THREE.LineBasicMaterial({
      color: new THREE.Color("#38bdf8"),
      transparent: true,
      opacity: 0.95,
      depthTest: true,
      depthWrite: false,
    });

    const highlightLine = new THREE.LineSegments(edgesGeometry, lineMaterial);
    highlightLine.name = "__wall_selection_highlight__";
    highlightLine.renderOrder = 999;
    // Ensure raycaster completely ignores the highlight overlay
    highlightLine.raycast = () => {};

    targetMesh.add(highlightLine);

    return () => {
      targetMesh.remove(highlightLine);
      edgesGeometry.dispose();
      lineMaterial.dispose();
    };
  }, [selectedWall, clonedScene]);

  // Apply ceiling visibility.
  useLayoutEffect(() => {
    const ceiling = clonedScene.getObjectByName("Ceiling_Main");
    if (!ceiling) return undefined;
    const raycast = ceiling.raycast;
    ceiling.visible = ceilingVisible && !topView;
    // Three's raycaster can still hit invisible meshes. Keep the plan editable.
    if (!ceiling.visible) ceiling.raycast = () => {};
    return () => { ceiling.raycast = raycast; };
  }, [clonedScene, ceilingVisible, topView]);

  // ------------------------------------------------------------
  // SELECTION & TAP / DRAG DISCRIMINATION
  // ------------------------------------------------------------

  const r3fHandledRef = useRef(false);

  const wallPointerStart = useRef({
    x: 0,
    y: 0,
  });

  const wallPointerMoved = useRef(false);

  const findWallMesh = (object) => {
    let current = object;

    while (current) {
      if (
        current.isMesh &&
        current.userData?.isWall
      ) {
        return current;
      }

      current = current.parent;
    }

    return null;
  };

  const handlePointerDown = (e) => {
    if (topView && e.button !== 0) return;
    if (topView && furnitureDragRef.current) return;
    r3fHandledRef.current = true;
    wallPointerMoved.current = false;

    wallPointerStart.current = {
      x: e.clientX,
      y: e.clientY,
    };
  };

  const handlePointerMove = (e) => {
    const dx =
      e.clientX -
      wallPointerStart.current.x;

    const dy =
      e.clientY -
      wallPointerStart.current.y;

    if (
      Math.hypot(dx, dy) >
      TAP_THRESHOLD
    ) {
      wallPointerMoved.current = true;
    }
  };

  const handlePointerUp = (e) => {
    if (topView && e.button !== 0) return;
    if (topView && furnitureDragRef.current) return;
    r3fHandledRef.current = true;

    if (wallPointerMoved.current) {
      return;
    }

    // Determine clicked object strictly from the front-most intersection under the pointer.
    // If the front-most hit is a ceiling/top surface, a wall behind it will NOT be selected.
    const frontHit = e.intersections?.[0];
    const frontObject = frontHit ? frontHit.object : e.object;
    const wall = findWallMesh(frontObject);

    e.stopPropagation();

    if (wall) {
      // Tap on visible wall -> select wall, deselect furniture
      clickArbiter.scheduleWallSelection(() => selectWall(wall.name));
    } else {
      // Tap on empty floor, ceiling, or other non-wall 3D surface -> deselect wall and furniture
      clickArbiter.scheduleWallSelection(() => {
        selectWall(null);
        selectFurniture(null);
      });
    }

    wallPointerMoved.current = false;
  };

  // Empty canvas tap handler (clicks in empty sky/space outside the house)
  useEffect(() => {
    const canvas = gl.domElement;
    let canvasPointerStart = { x: 0, y: 0 };

    const handleCanvasPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      r3fHandledRef.current = false;
      canvasPointerStart = { x: e.clientX, y: e.clientY };
    };

    const handleCanvasPointerUp = (e) => {
      if (e.button !== undefined && e.button !== 0) return;

      const dist = Math.hypot(
        e.clientX - canvasPointerStart.x,
        e.clientY - canvasPointerStart.y
      );

      // Drag/swipe gestures (camera look) must never trigger deselection
      if (dist > TAP_THRESHOLD) {
        return;
      }

      // Allow any R3F hit handler to run first (dispatched synchronously in pointer event cycle)
      setTimeout(() => {
        if (!r3fHandledRef.current) {
          // Empty canvas tapped -> deselect both wall and furniture
          clickArbiter.scheduleWallSelection(() => {
            selectWall(null);
            selectFurniture(null);
          });
        }
      }, 0);
    };

    canvas.addEventListener("pointerdown", handleCanvasPointerDown);
    canvas.addEventListener("pointerup", handleCanvasPointerUp);

    return () => {
      canvas.removeEventListener("pointerdown", handleCanvasPointerDown);
      canvas.removeEventListener("pointerup", handleCanvasPointerUp);
    };
  }, [gl, selectWall, selectFurniture]);

  return (
    <group
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      <primitive object={clonedScene} />

      {/* Shared Furniture Instances */}
      {furniture.map((item) => (
        <FurnitureItem
          key={item.id}
          item={item}
          isSelected={
            selectedFurnitureId === item.id
          }
          onSelect={selectFurniture}
          topView={topView}
          registerBounds={registerBounds}
          resolveMove={resolveMove}
          onMove={updateFurniture}
          onDragChange={onDragChange}
          onActivity={() => {
            r3fHandledRef.current = true;
          }}
        />
      ))}
    </group>
  );
}

useGLTF.preload("/models/flat.glb");
