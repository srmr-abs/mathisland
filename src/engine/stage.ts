import * as THREE from 'three';

export type Stage = ReturnType<typeof createStage>;

// Renderer, scene, camera and lights, kept at the size of the window.
export function createStage(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); // sharper than 2 only costs speed

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#14181f');

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  camera.position.set(0, 6, 10);
  camera.lookAt(0, 0.5, 0);

  const sun = new THREE.DirectionalLight('#ffffff', 2.5);
  sun.position.set(4, 8, 6);
  scene.add(sun, new THREE.HemisphereLight('#dbeafe', '#1f2937', 1.5));

  function resize() {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.zoom = Math.min(1, camera.aspect / 1.6); // zoom out on a phone held upright, so the sides stay in view
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  return { renderer, scene, camera };
}
