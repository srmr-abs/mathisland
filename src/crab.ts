// A crab that scuttles about. Bumping into it costs a heart, landing on it tips it over.

import * as THREE from 'three';
import { terrainHeight } from './layout';
import { BALL, BOX, Builder, CONE, ROUND } from './paint';
import type { Player } from './player';

const SHELL = '#ff6a4d';
const DARK = '#d94b34';

export class Crab {
  readonly group = new THREE.Group();
  private readonly legs: THREE.Mesh[] = [];
  private readonly goal = new THREE.Vector3();
  private time = 0;
  private wait = 0;
  private tipped = 0;
  on = false;

  constructor(scene: THREE.Scene) {
    const body = new Builder().add(ROUND, SHELL, { at: [0, 0.36, 0], size: [0.52, 0.27, 0.38] }).add(BALL, '#ffd9b8', { at: [0, 0.28, 0.12], size: [0.38, 0.15, 0.3] });
    for (const side of [-1, 1]) {
      body
        .add(BOX, DARK, { at: [side * 0.15, 0.64, 0.18], size: [0.05, 0.22, 0.05] })
        .add(BALL, '#ffffff', { at: [side * 0.15, 0.78, 0.2], size: 0.1 })
        .add(BALL, '#22222c', { at: [side * 0.15, 0.78, 0.28], size: 0.05 })
        .add(BOX, DARK, { at: [side * 0.56, 0.42, 0.24], turn: [0, side * -0.6, side * 0.5], size: [0.3, 0.1, 0.1] })
        .add(BALL, SHELL, { at: [side * 0.74, 0.56, 0.36], size: [0.18, 0.15, 0.14] })
        .add(CONE, SHELL, { at: [side * 0.68, 0.74, 0.42], turn: [0.2, 0, side * 0.35], size: [0.07, 0.24, 0.07] })
        .add(CONE, SHELL, { at: [side * 0.84, 0.72, 0.42], turn: [0.2, 0, side * -0.35], size: [0.07, 0.24, 0.07] });
    }
    this.group.add(body.mesh());
    for (const side of [-1, 1]) {
      const legs = new Builder();
      for (const z of [-0.2, 0, 0.2]) legs.add(BOX, DARK, { at: [side * 0.55, 0.17, z - 0.05], turn: [0, 0, side * -0.75], size: [0.38, 0.07, 0.07] });
      const mesh = legs.mesh();
      this.legs.push(mesh);
      this.group.add(mesh);
    }
    this.group.visible = false;
    scene.add(this.group);
  }

  enter() {
    this.on = this.group.visible = true;
    this.group.position.set(-6.6, terrainHeight(-6.6, 0.4), 0.4);
    this.goal.copy(this.group.position);
    this.wait = 1.5;
    this.tipped = 0;
  }
  leave() {
    this.on = this.group.visible = false;
  }

  update(dt: number, player: Player): 'bump' | 'tip' | null {
    if (!this.on) return null;
    this.time += dt;
    const at = this.group.position;
    this.tipped = Math.max(0, this.tipped - dt);
    const upside = this.tipped > 0.4 ? 1 : this.tipped / 0.4;
    this.group.rotation.z = upside * Math.PI;
    at.y = terrainHeight(at.x, at.z) + upside * 0.7;
    if (this.tipped > 0) {
      this.legs.forEach((leg, i) => (leg.rotation.x = Math.sin(this.time * 18 + i * 2) * 0.5));
      return null;
    }

    const dx = this.goal.x - at.x;
    const dz = this.goal.z - at.z;
    const left = Math.hypot(dx, dz);
    if (left < 0.1) {
      this.wait -= dt;
      if (this.wait <= 0) {
        // Half of the time it heads for where the player is now.
        const near = Math.random() < 0.5;
        const a = Math.random() * Math.PI * 2;
        this.goal.set(
          THREE.MathUtils.clamp(near ? player.at.x : Math.cos(a) * 5.5, -5.8, 5.8),
          0,
          THREE.MathUtils.clamp(near ? player.at.z : Math.sin(a) * 6, -6.5, 6.5),
        );
        this.wait = 0.5 + Math.random();
      }
    } else {
      const step = Math.min(left, 2.3 * dt);
      at.x += (dx / left) * step;
      at.z += (dz / left) * step;
      // Crabs walk sideways.
      let turn = Math.atan2(-dz, dx) - this.group.rotation.y;
      turn -= Math.round(turn / Math.PI) * Math.PI;
      this.group.rotation.y += turn * Math.min(1, dt * 6);
    }
    const speed = left < 0.1 ? 2 : 16;
    this.legs.forEach((leg, i) => (leg.rotation.x = Math.sin(this.time * speed + i * Math.PI) * 0.3));

    const gap = Math.hypot(player.at.x - at.x, player.at.z - at.z);
    if (gap > 0.85 || player.at.y > at.y + 1.1) return null;
    if (player.fall < -1 && player.at.y > at.y + 0.3) {
      this.tipped = 6;
      return 'tip';
    }
    return player.blinking ? null : 'bump';
  }
}
