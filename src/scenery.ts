// The island: ground, palms, rocks and small plants, and what the player bumps into.

import * as THREE from 'three';
import { BOAT, CRATE_SPOTS, ISLE, terrainHeight } from './layout';
import { BALL, Builder, CONE, LEAF, POLE, ROCK, TAPER, between, chance, leafPaint, paint } from './paint';
import type { Solids } from './solids';

const PALMS: [number, number][] = [[-7, -4.6], [-7.6, 1.6], [-5.4, 7.6], [6.9, -5.2], [7.5, 1.4], [5.6, 7.4], [-2.6, 9.6]];
const ROCKS: [number, number, number][] = [[-5.6, -7.6, 0.75], [5.9, -7.8, 0.6], [2.4, 9.9, 0.7], [7.4, 4.2, 0.55]];

function ground() {
  const shape = new THREE.PlaneGeometry(34, 42, 46, 56).rotateX(-Math.PI / 2);
  const at = shape.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i) + between(-0.2, 0.2);
    const z = at.getZ(i) + between(-0.2, 0.2);
    at.setXYZ(i, x, terrainHeight(x, z), z);
  }
  const faces = shape.toNonIndexed();
  shape.dispose();
  const points = faces.attributes.position;
  const colors = new Float32Array(points.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < points.count; i += 3) {
    const middle = (axis: 'getX' | 'getY' | 'getZ') => (points[axis](i) + points[axis](i + 1) + points[axis](i + 2)) / 3;
    const [x, y, z] = [middle('getX'), middle('getY'), middle('getZ')];
    const n = Math.hypot(x / ISLE.rx, z / ISLE.rz);
    const sandy = n > 0.68 + 0.05 * Math.sin(Math.atan2(z, x) * 6) || Math.hypot(x - BOAT.x, (z - BOAT.z) * 0.8) < 3.6;
    color.set(sandy ? '#ffdf9b' : chance() > 0.5 ? '#86ca55' : '#78bd4c');
    if (y < 0.15) color.multiplyScalar(0.86); // wet sand
    color.multiplyScalar(between(0.96, 1.04));
    for (let k = i; k < i + 3; k++) color.toArray(colors, k * 3);
  }
  faces.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  faces.computeVertexNormals();
  const mesh = new THREE.Mesh(faces, paint);
  mesh.receiveShadow = true;
  return mesh;
}

export function createScenery(scene: THREE.Scene, solids: Solids) {
  scene.add(ground());
  const still = new Builder();
  const leaves = new Builder();

  for (const [x, z] of PALMS) {
    const tall = between(3.4, 4.6);
    const y = terrainHeight(x, z) - 0.1;
    const lean = Math.sign(x) * between(0.2, 0.55);
    const bits = 5;
    for (let i = 0; i < bits; i++) {
      const t = i / bits;
      still.add(TAPER, i % 2 ? '#a9794a' : '#96683d', {
        at: [x + lean * t * t * 2, y + (t + 0.5 / bits) * tall, z],
        turn: [0, 0, -lean * t * 0.6],
        size: [0.28 - t * 0.09, tall / bits + 0.06, 0.28 - t * 0.09],
      });
    }
    const top: [number, number, number] = [x + lean * 1.75, y + tall, z];
    const start = between(0, 6);
    for (let i = 0; i < 8; i++) {
      leaves.add(LEAF, i % 2 ? '#3fae4e' : '#2f9a48', {
        at: top,
        turn: [0, start + (i / 8) * Math.PI * 2, i % 2 ? 0.12 : -0.18],
        size: [between(1.9, 2.3), 1.8, 2],
        sway: 0.8,
        grain: 0.09,
      });
    }
    for (let i = 0; i < 3; i++) {
      still.add(BALL, '#7b4a2b', { at: [top[0] + Math.cos(i * 2.1) * 0.24, top[1] - 0.18, top[2] + Math.sin(i * 2.1) * 0.24], size: 0.17 });
    }
    solids.disc(x, z, 0.28, y + tall);
  }

  for (const [x, z, size] of ROCKS) {
    const y = terrainHeight(x, z);
    still.add(ROCK, '#a3a9a6', { at: [x, y + size * 0.3, z], turn: [chance() * 3, chance() * 3, 0], size: [size, size * 0.8, size], grain: 0.08 });
    solids.disc(x, z, size * 0.85, y + size);
  }

  // Grass, flowers and bushes, clear of the places where crates land.
  for (let i = 0; i < 110; i++) {
    const a = chance() * Math.PI * 2;
    const r = Math.sqrt(chance()) * 0.66;
    const x = Math.cos(a) * r * ISLE.rx;
    const z = Math.sin(a) * r * ISLE.rz;
    if (CRATE_SPOTS.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 1)) continue;
    const y = terrainHeight(x, z);
    if (i % 4 === 0) {
      const tint = ['#ff6f91', '#ffffff', '#ff9a4d'][i % 3];
      leaves.add(POLE, '#3c9d49', { at: [x, y + 0.13, z], size: [0.03, 0.28, 0.03], sway: 0.1 });
      for (let k = 0; k < 5; k++) {
        const turn = (k / 5) * Math.PI * 2;
        leaves.add(BALL, tint, { at: [x + Math.cos(turn) * 0.11, y + 0.3, z + Math.sin(turn) * 0.11], size: [0.1, 0.06, 0.1], sway: 0.15 });
      }
      leaves.add(BALL, '#ffd23f', { at: [x, y + 0.33, z], size: 0.07, sway: 0.15 });
    } else {
      for (let k = 0; k < 3; k++) {
        leaves.add(CONE, '#5fb244', {
          at: [x + between(-0.12, 0.12), y + 0.15, z + between(-0.12, 0.12)],
          turn: [between(-0.35, 0.35), 0, between(-0.35, 0.35)],
          size: [0.055, 0.38, 0.055],
          sway: 0.25,
        });
      }
    }
  }
  for (const [x, z] of [[-6.4, -1.8], [6.4, -2.6], [-6.2, 4.4], [4.6, 8.8], [-7.3, -6.4]]) {
    const y = terrainHeight(x, z);
    for (let k = 0; k < 4; k++) {
      leaves.add(BALL, k % 2 ? '#3c9d49' : '#48ad50', { at: [x + between(-0.45, 0.45), y + between(0.25, 0.5), z + between(-0.4, 0.4)], size: between(0.4, 0.6), sway: 0.12, grain: 0.1 });
    }
    solids.disc(x, z, 0.55, y + 0.9);
  }
  // A starfish and a few shells on the sand.
  for (const [x, z, tint] of [[-3.4, -9.4, '#ff7a59'], [6.7, 6.4, '#ff7a59'], [-6.9, 6, '#ffd0dc'], [3.9, -9.6, '#fff']] as const) {
    const y = terrainHeight(x, z) + 0.04;
    for (let k = 0; k < 5; k++) still.add(CONE, tint, { at: [x + Math.cos(k * 1.257) * 0.16, y, z + Math.sin(k * 1.257) * 0.16], turn: [0, -k * 1.257, -Math.PI / 2], size: [0.1, 0.34, 0.06] });
  }
  scene.add(still.mesh(), leaves.mesh({ material: leafPaint }));
}
