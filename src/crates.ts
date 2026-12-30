// Four crates with numbers on them. One holds the answer.

import * as THREE from 'three';
import { CRATE_SPOTS, terrainHeight } from './layout';
import { Label } from './label';
import { shuffle } from './maths';
import { BOX, Builder } from './paint';

interface Crate {
  group: THREE.Group;
  label: Label;
  value: number;
  /** below 0: waiting to fall, 0 to 1: falling, 1: on the ground */
  drop: number;
  /** 0 while it stands, then rises to 1 as it vanishes */
  gone: number;
  on: boolean;
}

const SIZE = 1.05;
const REACH = 1.02;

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
    for (let i = 0; i < 4; i++) {
      const group = new THREE.Group();
      const label = new Label(1.25, 2);
      group.add(i ? new THREE.Mesh(first.geometry, first.material) : first);
      group.children[0].castShadow = group.children[0].receiveShadow = true;
      label.sprite.position.y = SIZE + 0.85;
      group.add(label.sprite);
      group.visible = false;
      scene.add(group);
      this.crates.push({ group, label, value: 0, drop: 0, gone: 0, on: false });
    }
  }

  /** Drops a new set, away from the player. */
  deal(values: number[], playerX: number, playerZ: number) {
    const spots = shuffle(CRATE_SPOTS.filter(([x, z]) => Math.hypot(x - playerX, z - playerZ) > 2.6));
    this.crates.forEach((crate, i) => {
      const [x, z] = spots[i];
      crate.value = values[i];
      crate.label.set(String(values[i]), 'board');
      crate.group.position.set(x, 30, z);
      crate.group.scale.setScalar(1);
      crate.group.visible = crate.on = true;
      crate.drop = -i * 0.12;
      crate.gone = 0;
    });
  }

  clear() {
    for (const crate of this.crates) crate.on = crate.group.visible = false;
  }

  /** The number on the crate that the player touches, or null. */
  touched(at: THREE.Vector3): number | null {
    for (const crate of this.crates) {
      if (!crate.on || crate.drop < 1 || at.y > crate.group.position.y + SIZE + 0.2) continue;
      if (Math.hypot(at.x - crate.group.position.x, at.z - crate.group.position.z) < REACH) return crate.value;
    }
    return null;
  }

  find(value: number) {
    return this.crates.find((crate) => crate.value === value)!.group.position;
  }

  /** Opens one crate. A right answer takes the others away too. */
  open(value: number, right: boolean) {
    for (const crate of this.crates) {
      if (!crate.on || (crate.value !== value && !right)) continue;
      crate.on = false;
      if (crate.value === value) crate.label.set(String(value), right ? 'good' : 'bad');
    }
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
