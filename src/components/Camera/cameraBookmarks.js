export const CAMERA_BOOKMARKS = [
  {
    id: "exterior",
    label: "Exterior",
    position: [10, 8, 10],
    target: [0, 1.6, 0],
    fov: 45,
  },
  {
    id: "living-room",
    label: "Living Room",
    position: [0.4, 1.6, 1.7],
    target: [0.4, 1.55, -1.6],
    fov: 60,
  },
  {
    id: "bedroom",
    label: "Bedroom",
    position: [0.7, 1.6, -2.2],
    target: [0.7, 1.55, -5.45],
    fov: 60,
  },
  {
    id: "kitchen-dining",
    label: "Kitchen / Dining",
    position: [-0.45, 1.6, 2.15],
    target: [-3.65, 1.55, 2.15],
    fov: 60,
  },
  {
    id: "balcony",
    label: "Balcony / Deck",
    position: [2.4, 1.9, 9.4],
    target: [2.4, 1.55, 5.8],
    fov: 55,
  },
];

const BOOKMARK_EVENT = "configurator:camera-bookmark";

export function requestCameraBookmark(id) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(BOOKMARK_EVENT, { detail: { id } }));
}

export { BOOKMARK_EVENT };
