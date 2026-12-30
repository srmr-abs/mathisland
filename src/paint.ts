// Builds one mesh out of many coloured shapes, so that the whole island costs a draw call or two.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Shared clock for everything that sways or flows. */
export const clock = { value: 0 };

const swaying = (material: THREE.MeshLambertMaterial) => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = clock;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float sway;\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        transformed.x += sway * 0.16 * sin(uTime * 1.6 + position.x * 0.35 + position.z * 0.2);
        transformed.y += sway * 0.07 * sin(uTime * 2.3 + position.z * 0.5);`,
      );
  };
  return material;
};

export const paint = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const leafPaint = swaying(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));

type Triple = [number, number, number];
interface Placing {
  at?: Triple;
  turn?: Triple;
  size?: Triple | number;
  sway?: number;
  /** Random light and dark between faces, from 0 to 1. */
  grain?: number;
}

const matrix = new THREE.Matrix4();
const quaternion = new THREE.Quaternion();
const euler = new THREE.Euler();
const position = new THREE.Vector3();
const scale = new THREE.Vector3();
const color = new THREE.Color();

// The same scenery every time, whatever Math.random does.
let seed = 7;
export const chance = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
export const between = (from: number, to: number) => from + (to - from) * chance();

export class Builder {
  private parts: THREE.BufferGeometry[] = [];

  add(shape: THREE.BufferGeometry, paintColor: string, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, sway = 0, grain = 0.05 }: Placing = {}) {
    const part = shape.index ? shape.toNonIndexed() : shape.clone();
    for (const name of Object.keys(part.attributes)) {
      if (name !== 'position' && name !== 'normal') part.deleteAttribute(name);
    }
    const [sx, sy, sz] = typeof size === 'number' ? [size, size, size] : size;
    matrix.compose(position.set(...at), quaternion.setFromEuler(euler.set(...turn)), scale.set(sx, sy, sz));
    part.applyMatrix4(matrix);

    const count = part.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const sways = new Float32Array(count);
    for (let i = 0; i < count; i += 3) {
      color.set(paintColor);
      color.multiplyScalar(1 + (chance() - 0.5) * 2 * grain);
      for (let k = i; k < i + 3; k++) {
        color.toArray(colors, k * 3);
        sways[k] = sway;
      }
    }
    part.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    part.setAttribute('sway', new THREE.BufferAttribute(sways, 1));
    this.parts.push(part);
    return this;
  }

  get empty() {
    return this.parts.length === 0;
  }

  mesh({ material = paint as THREE.Material, cast = true, receive = true } = {}) {
    const merged = mergeGeometries(this.parts);
    for (const part of this.parts) part.dispose();
    this.parts = [];
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    return mesh;
  }
}

// Plain shapes, one unit in size, shared by everything above.
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const BALL = new THREE.IcosahedronGeometry(1, 1);
export const ROUND = new THREE.IcosahedronGeometry(1, 2);
export const ROCK = new THREE.DodecahedronGeometry(1, 0);
export const POLE = new THREE.CylinderGeometry(1, 1, 1, 8);
export const DISC = new THREE.CylinderGeometry(1, 1, 1, 16);
export const TAPER = new THREE.CylinderGeometry(0.7, 1, 1, 7);
export const CONE = new THREE.ConeGeometry(1, 1, 6);

/** A palm leaf: narrow, folded along the middle and drooping, pointing along +x. */
export const LEAF = (() => {
  const spine: Triple[] = [[0, 0, 0], [0.35, 0.16, 0], [0.7, 0.05, 0], [1, -0.3, 0]];
  const width = [0.05, 0.2, 0.15, 0];
  const points: number[] = [];
  for (let i = 0; i < 3; i++) {
    for (const side of [-1, 1]) {
      const a = spine[i];
      const b = spine[i + 1];
      const aw: Triple = [a[0], a[1] - width[i] * 0.45, side * width[i]];
      const bw: Triple = [b[0], b[1] - width[i + 1] * 0.45, side * width[i + 1]];
      points.push(...a, ...b, ...aw, ...b, ...bw, ...aw);
    }
  }
  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  leaf.computeVertexNormals();
  return leaf;
})();
