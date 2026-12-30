// The broken boat on the north beach. Right answers put its ten pieces back.

import * as THREE from 'three';
import { BOAT, terrainHeight } from './layout';
import { BOX, Builder, CONE, POLE } from './paint';

export const PIECES = 10;
const FLY = 0.9; // seconds a new piece takes to fly in

export class Boat {
  readonly group = new THREE.Group();
  private readonly pieces: THREE.Mesh[] = [];
  private readonly homes: THREE.Vector3[] = [];
  private readonly from = new THREE.Vector3();
  private flying = -1;
  private flown = 0;
  private waiting = 0; // pieces that follow the one in the air
  private time = 0;
  private count = 0;
  private sailed = -1;

  constructor(scene: THREE.Scene) {
    const piece = (build: (b: Builder) => void) => {
      const builder = new Builder();
      build(builder);
      const mesh = builder.mesh();
      this.pieces.push(mesh);
      this.group.add(mesh);
      this.homes.push(mesh.position.clone());
    };
    // The bare ribs that are there from the start.
    const ribs = new Builder().add(BOX, '#7d5430', { at: [0, 0.12, 0], size: [3.4, 0.16, 0.24] });
    for (const x of [-1.2, -0.4, 0.4, 1.2]) {
      for (const side of [-1, 1]) ribs.add(BOX, '#8d6239', { at: [x, 0.42, side * 0.52], turn: [side * 0.45, 0, 0], size: [0.12, 0.75, 0.1] });
    }
    this.group.add(ribs.mesh());

    // Six planks, three a side, from the bottom up. Then the deck, mast, sail and flag.
    for (let row = 0; row < 3; row++) {
      for (const side of [-1, 1]) {
        piece((b) => {
          const tint = row === 1 ? '#ffe9c2' : '#e2553f';
          const out = 0.42 + row * 0.13;
          const long = 2.5 + row * 0.2;
          b.add(BOX, tint, { at: [-0.15, 0.24 + row * 0.25, side * out], turn: [side * 0.45, 0, 0], size: [long, 0.27, 0.09] });
          // Bent in towards the bow, and across the stern.
          b.add(BOX, tint, { at: [long / 2 + 0.18, 0.24 + row * 0.25, side * out * 0.52], turn: [side * 0.3, side * 0.72, 0], size: [0.95 + row * 0.12, 0.27, 0.09] });
          b.add(BOX, tint, { at: [-long / 2 - 0.12, 0.24 + row * 0.25, side * out * 0.5], turn: [0, 0, 0], size: [0.09, 0.27, out + 0.05] });
        });
      }
    }
    piece((b) => {
      for (let i = 0; i < 5; i++) b.add(BOX, i % 2 ? '#c99356' : '#b98249', { at: [-1.1 + i * 0.5, 0.5, 0], size: [0.46, 0.08, 1.05] });
    });
    piece((b) => b.add(POLE, '#8a5a34', { at: [0.15, 1.95, 0], size: [0.07, 3, 0.07] }));
    piece((b) => {
      b.add(CONE, '#fff6df', { at: [-0.5, 2.1, 0], turn: [0, Math.PI / 6, 0], size: [0.85, 2.1, 0.05] });
      b.add(BOX, '#ffc93c', { at: [-0.5, 1.45, 0], size: [1.16, 0.22, 0.12] });
    });
    piece((b) => b.add(CONE, '#19a59b', { at: [-0.15, 3.35, 0], turn: [0, 0, Math.PI / 2], size: [0.2, 0.6, 0.04] }));
    scene.add(this.group);
    this.reset(0);
  }

  reset(count: number) {
    this.count = count;
    this.flying = -1;
    this.waiting = 0;
    this.sailed = -1;
    this.group.position.set(BOAT.x, terrainHeight(BOAT.x, BOAT.z) - 0.02, BOAT.z);
    this.group.rotation.set(0, 0.32, 0.05);
    this.pieces.forEach((mesh, i) => {
      mesh.visible = i < count;
      mesh.position.copy(this.homes[i]);
      mesh.rotation.set(0, 0, 0);
      mesh.scale.setScalar(1);
    });
  }

  /** Sends the next pieces, one after the other, from a place in the world to their places on the boat. */
  mend(x: number, y: number, z: number, pieces: number) {
    this.land();
    while (this.waiting > 0) {
      this.launch();
      this.land();
    }
    this.group.updateMatrixWorld();
    this.group.worldToLocal(this.from.set(x, y, z));
    this.waiting = pieces;
    this.launch();
  }

  private launch() {
    this.waiting--;
    this.flying = this.count++;
    this.flown = 0;
    this.pieces[this.flying].visible = true;
  }

  private land() {
    if (this.flying < 0) return;
    const mesh = this.pieces[this.flying];
    mesh.position.copy(this.homes[this.flying]);
    mesh.rotation.set(0, 0, 0);
    mesh.scale.setScalar(1);
    this.flying = -1;
  }

  get done() {
    return this.count === PIECES && this.flying < 0;
  }
  get sailing() {
    return this.sailed >= 0;
  }

  setSail() {
    this.sailed = 0;
  }

  /** Seconds since it set sail. */
  get voyage() {
    return this.sailed;
  }

  /** Returns true in the frame when a piece lands. */
  update(dt: number) {
    this.time += dt;
    if (this.sailed >= 0) {
      this.sailed += dt;
      const t = this.sailed;
      const turned = THREE.MathUtils.smoothstep(t, 0.2, 2);
      this.group.rotation.set(Math.sin(this.time * 1.7) * 0.05, THREE.MathUtils.lerp(0.32, Math.PI / 2, turned), Math.sin(this.time * 1.2) * 0.04);
      const z = BOAT.z - Math.max(0, t - 0.6) ** 1.6 * 0.95;
      const land = terrainHeight(BOAT.x, z) - 0.02;
      // The sail and flag swing out to catch the wind.
      for (const mesh of this.pieces.slice(8)) mesh.rotation.y = turned * 1.05;
      this.group.position.set(BOAT.x, Math.max(land, -0.14 + Math.sin(this.time * 2) * 0.05), z);
      return false;
    }
    if (this.flying < 0) return false;
    this.flown += dt / FLY;
    const t = Math.min(1, this.flown);
    const ease = t * t * (3 - 2 * t);
    const mesh = this.pieces[this.flying];
    mesh.position.lerpVectors(this.from, this.homes[this.flying], ease);
    mesh.position.y += Math.sin(t * Math.PI) * 3.2;
    mesh.rotation.set(0, (1 - ease) * 9, (1 - ease) * 5);
    mesh.scale.setScalar(0.5 + ease * 0.5);
    if (t < 1) return false;
    this.land();
    if (this.waiting > 0) this.launch();
    return true;
  }
}

