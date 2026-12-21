import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const HOME_POSITION = new THREE.Vector3(10, 8, 10);
const HOME_TARGET = new THREE.Vector3(0, 1.6, 0);
const TOUR_SHOTS = [
  { at: 0, position: [10, 8, 10], target: [0, 1.6, 0], fov: 45 },
  { at: 1000, position: [2.4, 2.2, 11], target: [1.2, 1.5, 5.4], fov: 55 },
  { at: 2500, position: [2.4, 1.7, 7.1], target: [1.1, 1.55, 2.5], fov: 58 },
  { at: 3900, position: [0.5, 1.65, 2.1], target: [0.3, 1.55, -1.7], fov: 58 },
  { at: 5200, position: [-0.7, 1.9, 0.8], target: [-0.4, 1.55, -3.3], fov: 54 },
];
const TOUR_DURATION = 6000;
const HANDOFF_DURATION = 700;

const smooth = (value) => value * value * (3 - 2 * value);

function vector(values) {
  return new THREE.Vector3(...values);
}

export default function DesktopIntroTour({ onFinish }) {
  const { camera, controls } = useThree();
  const startedAt = useRef(performance.now());
  const handoff = useRef(null);
  const finished = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    if (controls) controls.enabled = false;

    const finish = () => {
      if (finished.current || handoff.current) return;
      handoff.current = {
        startedAt: performance.now(),
        position: camera.position.clone(),
        target: controls?.target?.clone() || vector([0, 1.6, 0]),
        fov: camera.fov,
      };
    };
    const onKeyDown = () => finish();
    const onPointerDown = () => finish();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("desktop-intro-skip", finish);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("desktop-intro-skip", finish);
      if (controls) controls.enabled = true;
    };
  }, [camera, controls]);

  useFrame(() => {
    const orbitControls = controls;
    if (finished.current) return;
    if (orbitControls) orbitControls.enabled = false;

    const now = performance.now();
    const elapsed = now - startedAt.current;
    let position;
    let target;
    let fov;

    if (handoff.current) {
      const flight = handoff.current;
      const progress = Math.min(1, (now - flight.startedAt) / HANDOFF_DURATION);
      const eased = smooth(progress);
      position = flight.position.clone().lerp(HOME_POSITION, eased);
      target = flight.target.clone().lerp(HOME_TARGET, eased);
      fov = THREE.MathUtils.lerp(flight.fov, 45, eased);
      if (progress >= 1) {
        position.copy(HOME_POSITION);
        target.copy(HOME_TARGET);
        fov = 45;
        if (orbitControls) orbitControls.enabled = true;
        finished.current = true;
        onFinishRef.current?.();
      }
    } else if (elapsed >= TOUR_DURATION) {
      handoff.current = {
        startedAt: now,
        position: camera.position.clone(),
        target: orbitControls?.target?.clone() || vector([0, 1.6, 0]),
        fov: camera.fov,
      };
      return;
    } else {
      let from = TOUR_SHOTS[0];
      let to = TOUR_SHOTS[1];
      for (let index = 0; index < TOUR_SHOTS.length - 1; index += 1) {
        if (elapsed >= TOUR_SHOTS[index].at && elapsed < TOUR_SHOTS[index + 1].at) {
          from = TOUR_SHOTS[index];
          to = TOUR_SHOTS[index + 1];
          break;
        }
      }
      const progress = smooth(Math.max(0, Math.min(1, (elapsed - from.at) / (to.at - from.at))));
      position = vector(from.position).lerp(vector(to.position), progress);
      target = vector(from.target).lerp(vector(to.target), progress);
      fov = THREE.MathUtils.lerp(from.fov, to.fov, progress);
    }

    camera.position.copy(position);
    camera.lookAt(target);
    if (orbitControls) {
      orbitControls.target.copy(target);
      orbitControls.update();
    }
    if ("fov" in camera) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
