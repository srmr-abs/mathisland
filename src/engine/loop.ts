import * as THREE from 'three';
import { endInputFrame } from './input';
import type { Stage } from './stage';

// Calls update(dt) and draws the scene, once per screen refresh.
export function startLoop({ renderer, scene, camera }: Stage, update: (dt: number) => void) {
  const timer = new THREE.Timer();
  timer.connect(document); // no big jump after the tab was hidden

  let slow = 0;
  renderer.setAnimationLoop((now) => {
    timer.update(now);
    const real = Math.max(0, timer.getDelta()); // the first one can come out just below 0
    // A phone that can't keep up gets a coarser picture instead of a slower game.
    slow = Math.max(0, slow + (real > 0.028 ? 1 : -1.5));
    if (slow > 60 && renderer.getPixelRatio() > 1) {
      renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() * 0.75));
      slow = 0;
    }
    update(Math.min(real, 0.1)); // a slow frame must not throw things through walls
    renderer.render(scene, camera);
    endInputFrame();
  });
}
