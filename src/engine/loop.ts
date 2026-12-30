import * as THREE from 'three';
import { endInputFrame } from './input';
import type { Stage } from './stage';

// Calls update(dt) and draws the scene, once per screen refresh.
export function startLoop({ renderer, scene, camera }: Stage, update: (dt: number) => void) {
  const timer = new THREE.Timer();
  timer.connect(document); // no big jump after the tab was hidden

  renderer.setAnimationLoop((now) => {
    timer.update(now);
    update(Math.min(timer.getDelta(), 0.1)); // a slow frame must not throw things through walls
    renderer.render(scene, camera);
    endInputFrame();
  });
}
