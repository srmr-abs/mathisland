// The crates that the player runs to, with numbers or dots on them.

import * as THREE from 'three';
import { CRATE_SPOTS, terrainHeight } from './layout';
import { Label, type LabelLook } from './label';
import { shuffle } from './maths';
import { BOX, Builder } from './paint';

/** What a crate shows. */
export interface Face {
  value: number;
  dots?: boolean;
}

export interface Crate extends Required<Face> {
  group: THREE.Group;
  label: Label;
  /** below 0: waiting to fall, 0 to 1: falling, 1: on the ground */
  drop: number;
  /** 0 while it stands, then rises to 1 as it vanishes */
  gone: number;
  on: boolean;
  /** False after a touch, until the player has stepped away. */
  ready: boolean;
}

const SIZE = 1.05;
const REACH = 1.02;
const MOST = 6;

export class Crates {
  private readonly crates: Crate[] = [];
  private time = 0;
  /** Set for one frame when a crate lands. */
  landed = false;

  constructor(scene: THREE.Scene) {
    const builder = new Builder().add(BOX, '#d19a5b', { at: [0, SIZE / 2, 0], size: SIZE * 0.94 });
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) builder.add(BOX, '#9c6734', { at: [x * SIZE * 0.45, SIZE / 2, z * SIZE * 0.45], size: [0.15, SIZE, 0.15] });
      builder.add(BOX, '#9c6734', { at: [0, x > 0 ? SIZE * 0.95 : 0.06, 0], size: [SIZE, 0.13, SIZE] });
    }
    const first = builder.mesh();
    for (let i = 0; i < MOST; i++) {
      const group = new THREE.Group();
      const label = new Label(1.25, 2);
      group.add(i ? new THREE.Mesh(first.geometry, first.material) : first);
      group.children[0].castShadow = group.children[0].receiveShadow = true;
      label.sprite.position.y = SIZE + 0.85;
      group.add(label.sprite);
      group.visible = false;
      scene.add(group);
      this.crates.push({ group, label, value: 0, dots: false, drop: 0, gone: 0, on: false, ready: true });
    }
  }

  /** Drops a new set, away from the player. */
  deal(faces: Face[], playerX: number, playerZ: number) {
    this.clear();
    const spots = shuffle(CRATE_SPOTS.filter(([x, z]) => Math.hypot(x - playerX, z - playerZ) > 2.6));
    shuffle([...faces]).forEach(({ value, dots = false }, i) => {
      const crate = this.crates[i];
      const [x, z] = spots[i];
      Object.assign(crate, { value, dots, drop: -i * 0.12, gone: 0, on: true, ready: true });
      crate.label.set(String(value), 'board', dots);
      crate.group.position.set(x, 30, z);
      crate.group.scale.setScalar(1);
      crate.group.visible = true;
    });
  }

  clear() {
    for (const crate of this.crates) crate.on = crate.group.visible = false;
  }

  /** The crate that the player has just run into, or null. */
  touched(at: THREE.Vector3): Crate | null {
    let hit: Crate | null = null;
    for (const crate of this.crates) {
      if (!crate.on || crate.drop < 1) continue;
      const gap = Math.hypot(at.x - crate.group.position.x, at.z - crate.group.position.z);
      if (gap > REACH + 0.4) crate.ready = true;
      if (hit || !crate.ready || gap > REACH || at.y > crate.group.position.y + SIZE + 0.2) continue;
      crate.ready = false;
      hit = crate;
    }
    return hit;
  }

  look(crate: Crate, look: LabelLook) {
    crate.label.set(String(crate.value), look, crate.dots);
  }

  /** Opens one crate, which then vanishes. */
  open(crate: Crate, right: boolean) {
    crate.on = false;
    this.look(crate, right ? 'good' : 'bad');
  }

  /** Takes away the ones that are left. */
  finish() {
    for (const crate of this.crates) crate.on = false;
  }

  update(dt: number) {
    this.time += dt;
    this.landed = false;
    this.crates.forEach((crate, i) => {
      if (!crate.group.visible) return;
      const { group } = crate;
      const floor = terrainHeight(group.position.x, group.position.z) - 0.05;
      if (crate.drop < 1) {
        crate.drop = Math.min(1, crate.drop + dt / 0.55);
        const t = Math.max(0, crate.drop);
        group.position.y = floor + (1 - t * t) * 11;
        if (crate.drop === 1) this.landed = true;
      }
      if (crate.on) {
        crate.label.scale(1 + Math.sin(this.time * 3 + i) * 0.04);
        return;
      }
      crate.gone = Math.min(1, crate.gone + dt / 0.45);
      group.scale.setScalar(Math.max(0.001, 1 - crate.gone ** 2));
      group.position.y = floor + Math.sin(crate.gone * Math.PI) * 0.6;
      if (crate.gone === 1) group.visible = false;
    });
  }
}
