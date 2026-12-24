import * as THREE from "three";

// Interior faces of the flat's floor, in the model's world coordinates.
const FLOOR = { minX: -3.94, maxX: 4.03, minZ: -5.85, maxZ: 5.84 };
const CLEARANCE = 0.015;

export function getModelBounds(model) {
  if (!model) return null;
  model.updateWorldMatrix(true, true);
  const inverse = model.matrixWorld.clone().invert();
  const bounds = new THREE.Box3();
  const transform = new THREE.Matrix4();
  model.traverse((child) => {
    if (!child.isMesh || !child.geometry) return;
    if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
    if (!child.geometry.boundingBox) return;
    transform.multiplyMatrices(inverse, child.matrixWorld);
    bounds.union(child.geometry.boundingBox.clone().applyMatrix4(transform));
  });
  return bounds.isEmpty() ? null : bounds;
}

export function getWallGeometry(scene) {
  scene.updateWorldMatrix(true, true);
  const triangles = [];
  scene.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.userData.isWall) return;
    const positions = mesh.geometry?.attributes?.position;
    if (!positions) return;
    const index = mesh.geometry.index;
    const count = index ? index.count : positions.count;
    for (let i = 0; i + 2 < count; i += 3) {
      const triangle = [0, 1, 2].map((offset) => {
        const vertex = index ? index.getX(i + offset) : i + offset;
        return new THREE.Vector3().fromBufferAttribute(positions, vertex).applyMatrix4(mesh.matrixWorld);
      });
      if (Math.max(...triangle.map((p) => p.y)) > 0.025) triangles.push(triangle);
    }
  });
  return { triangles, byHeight: new Map() };
}

function clipAtHeight(points, height, above) {
  const result = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const aInside = above ? a.y >= height : a.y <= height;
    const bInside = above ? b.y >= height : b.y <= height;
    if (aInside) result.push(a);
    if (aInside !== bInside) result.push(a.clone().lerp(b, (height - a.y) / (b.y - a.y)));
  }
  return result;
}

function bounds2D(points) {
  return {
    minX: Math.min(...points.map((p) => p.x)), maxX: Math.max(...points.map((p) => p.x)),
    minZ: Math.min(...points.map((p) => p.z)), maxZ: Math.max(...points.map((p) => p.z)),
  };
}

function wallPolygons(walls, height) {
  const key = height.toFixed(2);
  if (walls.byHeight.has(key)) return walls.byHeight.get(key);
  const polygons = [];
  for (const triangle of walls.triangles) {
    const points = clipAtHeight(clipAtHeight(triangle, 0.025, true), height, false);
    if (points.length >= 2) polygons.push({ points, bounds: bounds2D(points) });
  }
  walls.byHeight.set(key, polygons);
  return polygons;
}

function overlapDepth(a, b) {
  if (a.bounds.maxX <= b.bounds.minX + CLEARANCE || b.bounds.maxX <= a.bounds.minX + CLEARANCE ||
      a.bounds.maxZ <= b.bounds.minZ + CLEARANCE || b.bounds.maxZ <= a.bounds.minZ + CLEARANCE) return 0;

  // Separating axes also work for the line segments produced by vertical walls.
  let depth = Infinity;
  for (const polygon of [a.points, b.points]) {
    for (let i = 0; i < polygon.length; i++) {
      const p = polygon[i], q = polygon[(i + 1) % polygon.length];
      const length = Math.hypot(q.x - p.x, q.z - p.z);
      if (length < 0.00001) continue;
      const x = -(q.z - p.z) / length, z = (q.x - p.x) / length;
      const ap = a.points.map((v) => v.x * x + v.z * z);
      const bp = b.points.map((v) => v.x * x + v.z * z);
      const overlap = Math.min(Math.max(...ap) - Math.min(...bp), Math.max(...bp) - Math.min(...ap));
      if (overlap <= CLEARANCE) return 0;
      depth = Math.min(depth, overlap);
    }
  }
  return Number.isFinite(depth) ? depth : 0;
}

function footprintOffsets(item, bounds) {
  const [sx, , sz] = item.scale || [1, 1, 1];
  const angle = item.rotation?.[1] || 0;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return [
    [bounds.min.x, bounds.min.z], [bounds.max.x, bounds.min.z],
    [bounds.max.x, bounds.max.z], [bounds.min.x, bounds.max.z],
  ].map(([x, z]) => ({ x: cos * x * sx + sin * z * sz, z: -sin * x * sx + cos * z * sz }));
}

function placementDepth(item, bounds, walls) {
  const offsets = footprintOffsets(item, bounds);
  const height = item.position[1] + bounds.max.y * (item.scale?.[1] ?? 1);
  const polygons = wallPolygons(walls, height);
  return (x, z) => {
    const points = offsets.map((p) => ({ x: p.x + x, z: p.z + z }));
    const extent = bounds2D(points);
    let depth = Math.max(0, FLOOR.minX - extent.minX, extent.maxX - FLOOR.maxX, FLOOR.minZ - extent.minZ, extent.maxZ - FLOOR.maxZ);
    const shape = { points, bounds: extent };
    for (const wall of polygons) depth = Math.max(depth, overlapDepth(shape, wall));
    return depth;
  };
}

export function isFurniturePlacementClear(item, bounds, walls) {
  return !bounds || !walls || placementDepth(item, bounds, walls)(item.position[0], item.position[2]) <= 0.0001;
}

export function resolveFurnitureMove(item, desired, bounds, walls) {
  if (!bounds || !walls) return desired;
  const offsets = footprintOffsets(item, bounds);
  const extent = bounds2D(offsets);
  const minX = FLOOR.minX - extent.minX, maxX = FLOOR.maxX - extent.maxX;
  const minZ = FLOOR.minZ - extent.minZ, maxZ = FLOOR.maxZ - extent.maxZ;
  if (minX > maxX || minZ > maxZ) return [...item.position];
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const target = [clamp(desired[0], minX, maxX), item.position[1], clamp(desired[2], minZ, maxZ)];
  const depthAt = placementDepth(item, bounds, walls);
  let [x, , z] = item.position;
  let depth = depthAt(x, z);
  // Existing placements inside a wall can still be moved out of it.
  const improves = (next) => next <= 0.0001 || next < depth - 0.0001;
  const steps = Math.max(1, Math.min(160, Math.ceil(Math.hypot(target[0] - x, target[2] - z) / 0.12)));
  const dx = (target[0] - x) / steps, dz = (target[2] - z) / steps;
  for (let i = 0; i < steps; i++) {
    const candidates = [[x + dx, z + dz], [x + dx, z], [x, z + dz]];
    let next = null;
    for (const [nx, nz] of candidates) {
      const candidateDepth = depthAt(nx, nz);
      if (improves(candidateDepth)) { next = { x: nx, z: nz, depth: candidateDepth }; break; }
    }
    if (!next) break;
    x = next.x;
    z = next.z;
    depth = next.depth;
  }
  return [x, item.position[1], z];
}
