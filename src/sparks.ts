// Little bits that fly out of things: splinters, puffs and confetti. One fixed pool, nothing made during play.

import * as THREE from 'three';

const COUNT = 220;
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const turn = new THREE.Quaternion();
const spin = new THREE.Euler();
const scale = new THREE.Vector3();
const color = new THREE.Color();

export class Sparks {
  private readonly mesh: THREE.InstancedMesh;
  private readonly bits = Array.from({ length: COUNT }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, long: 1, size: 0, fall: 12 }));
  private next = 0;

  constructor(scene: THREE.Scene) {
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.35), new THREE.MeshBasicMaterial(), COUNT);
    this.mesh.frustumCulled = false;
    this.mesh.setColorAt(0, color.set('#fff'));
    scene.add(this.mesh);
    this.update(0);
  }

  burst(x: number, y: number, z: number, colors: string[], count: number, { speed = 4, size = 0.14, fall = 12, long = 0.8 } = {}) {
    for (let i = 0; i < count; i++) {
      const bit = this.bits[this.next];
      const a = Math.random() * Math.PI * 2;
      const out = Math.random() * speed;
      Object.assign(bit, { x, y, z, vx: Math.cos(a) * out, vz: Math.sin(a) * out, vy: (0.4 + Math.random()) * speed, size: size * (0.6 + Math.random() * 0.8), fall });
      bit.life = bit.long = long * (0.7 + Math.random() * 0.6);
      this.mesh.setColorAt(this.next, color.set(colors[i % colors.length]));
      this.next = (this.next + 1) % COUNT;
    }
    this.mesh.instanceColor!.needsUpdate = true;
  }

  update(dt: number) {
    this.bits.forEach((bit, i) => {
      bit.life = Math.max(0, bit.life - dt);
      bit.vy -= bit.fall * dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      bit.z += bit.vz * dt;
      spin.set(bit.life * 7 + i, bit.life * 5 + i, 0);
      matrix.compose(position.set(bit.x, bit.y, bit.z), turn.setFromEuler(spin), scale.setScalar(bit.size * Math.min(1, (bit.life / bit.long) * 2)));
      this.mesh.setMatrixAt(i, matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
