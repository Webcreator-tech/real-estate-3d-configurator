// Interior bounds in the flat model's world coordinates (metres). The margins
// keep furniture clear of the wall faces.
export const FURNITURE_ROOMS = {
  living: { name: "Living Room", minX: -1.15, maxX: 4.03, minZ: -1.52, maxZ: 5.84 },
  bedroom: { name: "Bedroom", minX: -1.15, maxX: 4.03, minZ: -5.84, maxZ: -1.77 },
  kitchen: { name: "Kitchen / Dining", minX: -3.94, maxX: -1.4, minZ: -1.52, maxZ: 5.84 },
  bathroom: { name: "Bathroom", minX: -3.94, maxX: -1.4, minZ: -5.84, maxZ: -1.75 },
};

const WALL_GAP = 0.12;
const ITEM_GAP = 0.12;
// Clear zones on both sides of the model's four doorways.
const DOOR_CLEARANCE = [
  [-0.55, 0.86, -2.7, -0.62],
  [-2.3, -0.25, 3.9, 5.18],
  [1.65, 3.1, 4.9, 5.84],
  [-2.3, -1.15, -5.72, -4.48],
];

function blocksDoor(x, z, extent) {
  return DOOR_CLEARANCE.some(([minX, maxX, minZ, maxZ]) =>
    x + extent[0] > minX && x - extent[0] < maxX &&
    z + extent[1] > minZ && z - extent[1] < maxZ);
}

function halfExtents(entry, scale = [1, 1, 1], yaw = 0) {
  const [width, depth] = entry.footprint || [entry.defaultDimensions[0], entry.defaultDimensions[2]];
  const x = width * (scale[0] ?? 1) / 2;
  const z = depth * (scale[2] ?? 1) / 2;
  return [Math.abs(Math.cos(yaw)) * x + Math.abs(Math.sin(yaw)) * z,
    Math.abs(Math.sin(yaw)) * x + Math.abs(Math.cos(yaw)) * z];
}

function overlaps(x, z, extent, other, catalog) {
  const entry = catalog.find((item) => item.type === other.type);
  if (!entry || !other.position) return false;
  const [ox, oz] = halfExtents(entry, other.scale, other.rotation?.[1]);
  return Math.abs(x - other.position[0]) < extent[0] + ox + ITEM_GAP &&
    Math.abs(z - other.position[2]) < extent[1] + oz + ITEM_GAP;
}

export function findFurniturePlacement(entry, furniture, catalog) {
  const room = FURNITURE_ROOMS[entry.room];
  if (!room || furniture.length >= 100) return null;
  const yaw = entry.yaw || 0;
  const extent = halfExtents(entry, entry.defaultScale, yaw);
  const minX = room.minX + extent[0] + WALL_GAP;
  const maxX = room.maxX - extent[0] - WALL_GAP;
  const minZ = room.minZ + extent[1] + WALL_GAP;
  const maxZ = room.maxZ - extent[1] - WALL_GAP;
  if (minX > maxX || minZ > maxZ) return null;
  const targetX = minX + (maxX - minX) * entry.anchor[0];
  const targetZ = minZ + (maxZ - minZ) * entry.anchor[1];
  const candidates = [[targetX, targetZ]];
  const nx = Math.max(1, Math.ceil((maxX - minX) / 0.2));
  const nz = Math.max(1, Math.ceil((maxZ - minZ) / 0.2));
  for (let ix = 0; ix <= nx; ix++) {
    for (let iz = 0; iz <= nz; iz++) {
      candidates.push([minX + (maxX - minX) * ix / nx, minZ + (maxZ - minZ) * iz / nz]);
    }
  }
  candidates.sort((a, b) => (a[0] - targetX) ** 2 + (a[1] - targetZ) ** 2 -
    (b[0] - targetX) ** 2 - (b[1] - targetZ) ** 2);
  const spot = candidates.find(([x, z]) => (entry.type === "rug" || !blocksDoor(x, z, extent)) && !furniture.some((other) => {
    // Rugs can sit underneath furniture, but not on top of another rug.
    if ((entry.type === "rug") !== (other.type === "rug")) return false;
    return overlaps(x, z, extent, other, catalog);
  }));
  return spot ? { position: [spot[0], 0, spot[1]], rotation: [0, yaw, 0] } : null;
}
