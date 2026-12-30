import * as THREE from 'three';
import { input } from './engine/input';
import { beep } from './engine/sound';
import type { Stage } from './engine/stage';

// The game itself. Start changing things here.
export function createGame({ scene }: Stage) {
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#ff8a3d' }),
  );
  scene.add(cube, new THREE.GridHelper(20, 20, '#4a5568', '#2d3748'));

  const speed = 5;
  const gravity = 20;
  let fallSpeed = 0;
  let height = 0;

  // Runs once per frame. dt is the time since the last frame, in seconds.
  return function update(dt: number) {
    cube.rotation.y += dt;

    cube.position.x = THREE.MathUtils.clamp(cube.position.x + input.x * speed * dt, -4, 4);
    cube.position.z = THREE.MathUtils.clamp(cube.position.z - input.y * speed * dt, -4, 4);

    if (input.action && height === 0) {
      fallSpeed = -8;
      beep(520);
    }
    fallSpeed += gravity * dt;
    height = Math.max(0, height - fallSpeed * dt);
    if (height === 0) fallSpeed = 0;
    cube.position.y = 0.5 + height;
  };
}
