import { useLayoutEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

const HEIGHT = 36;

// A straight-down camera for the desktop editor. The active camera controller
// is suspended while this is mounted, then its exact pose is restored.
export default function DesktopTopView() {
  const { camera, gl, size } = useThree();
  const zoom = useRef(1);
  const span = useRef(17);

  const updateProjection = () => {
    if (!("fov" in camera)) return;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(span.current / zoom.current / (2 * HEIGHT)));
    camera.updateProjectionMatrix();
  };

  useLayoutEffect(() => {
    const previous = {
      position: camera.position.clone(), quaternion: camera.quaternion.clone(), fov: camera.fov,
    };
    camera.position.set(0, HEIGHT, 0);
    camera.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    camera.updateMatrixWorld();
    const canvas = gl.domElement;
    let pan = null;
    const wheel = (event) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      zoom.current = THREE.MathUtils.clamp(zoom.current * Math.exp(-event.deltaY * 0.001), 0.8, 4);
      updateProjection();
    };
    const down = (event) => {
      if (event.button !== 1 && event.button !== 2) return;
      event.preventDefault();
      pan = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event) => {
      if (!pan || pan.id !== event.pointerId) return;
      const scale = span.current / zoom.current / Math.max(1, canvas.clientHeight);
      camera.position.x -= (event.clientX - pan.x) * scale;
      camera.position.z -= (event.clientY - pan.y) * scale;
      pan.x = event.clientX;
      pan.y = event.clientY;
      camera.updateMatrixWorld();
    };
    const up = (event) => {
      if (!pan || pan.id !== event.pointerId) return;
      pan = null;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    const contextMenu = (event) => event.preventDefault();
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("contextmenu", contextMenu);
    return () => {
      if (pan && canvas.hasPointerCapture(pan.id)) canvas.releasePointerCapture(pan.id);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("contextmenu", contextMenu);
      camera.position.copy(previous.position);
      camera.quaternion.copy(previous.quaternion);
      if ("fov" in camera) { camera.fov = previous.fov; camera.updateProjectionMatrix(); }
      camera.updateMatrixWorld();
    };
  }, [camera, gl]);

  useLayoutEffect(() => {
    const aspect = Math.max(1, size.width) / Math.max(1, size.height);
    span.current = Math.max(17, 12 / aspect);
    updateProjection();
  }, [camera, size.width, size.height]);

  return null;
}
