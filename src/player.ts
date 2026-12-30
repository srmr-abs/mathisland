// Pip the rabbit: how Pip looks, runs and jumps.

import * as THREE from 'three';
import { terrainHeight } from './layout';
import { BALL, BOX, Builder, DISC, ROUND } from './paint';
import type { Solids } from './solids';

const SPEED = 6.4;
const JUMP = 8.6;
const GRAVITY = 23;
const RADIUS = 0.36;

const FUR = '#e4dad5';
const CREAM = '#fffaf2';
const PINK = '#ff9fae';

export class Player {
  readonly group = new THREE.Group();
  readonly at = this.group.position;
  fall = 0; // speed upwards
  grounded = true;
  justJumped = false;
  justLanded = false;
  private readonly body = new THREE.Group();
  private readonly legs: THREE.Mesh[] = [];
  private readonly arms: THREE.Mesh[] = [];
  private readonly ears: THREE.Mesh[] = [];
  private readonly tail: THREE.Mesh;
  private readonly shade: THREE.Mesh;
  private vx = 0;
  private vz = 0;
  private stride = 0;
  private heading = Math.PI;
  private squash = 0;
  private sinceGround = 0;
  private sinceAsk = 1;
  private cheering = 0;
  private flash = 0;

  constructor(private readonly scene: THREE.Scene, private readonly solids: Solids) {
    const torso = new Builder()
      .add(ROUND, FUR, { at: [0, 0.58, 0], size: [0.34, 0.42, 0.3] })
      .add(ROUND, CREAM, { at: [0, 0.55, 0.08], size: [0.26, 0.34, 0.25] })
      .add(DISC, '#19a59b', { at: [0, 0.9, 0], size: [0.29, 0.13, 0.27] }) // scarf
      .add(BOX, '#19a59b', { at: [0.16, 0.76, 0.25], turn: [0.25, 0, 0.2], size: [0.13, 0.26, 0.06] })
      .add(ROUND, FUR, { at: [0, 1.16, 0.02], size: [0.36, 0.31, 0.33] }) // head
      .add(BALL, PINK, { at: [0, 1.13, 0.4], size: [0.055, 0.04, 0.035] })
      .add(BOX, '#ffffff', { at: [0, 0.965, 0.37], size: [0.1, 0.1, 0.03] }); // front teeth
    for (const side of [-1, 1]) {
      torso
        .add(BALL, '#2a1a16', { at: [side * 0.17, 1.22, 0.29], size: [0.052, 0.07, 0.04] })
        .add(BALL, '#ffffff', { at: [side * 0.155, 1.245, 0.325], size: 0.018 })
        .add(ROUND, CREAM, { at: [side * 0.085, 1.05, 0.29], size: [0.115, 0.09, 0.1] }); // cheeks
    }
    // The straw hat.
    torso
      .add(DISC, '#ffd97a', { at: [0, 1.38, -0.03], turn: [-0.12, 0, 0], size: [0.52, 0.045, 0.5] })
      .add(ROUND, '#ffd97a', { at: [0, 1.44, -0.05], size: [0.29, 0.24, 0.28] })
      .add(DISC, '#e2553f', { at: [0, 1.44, -0.045], turn: [-0.12, 0, 0], size: [0.3, 0.08, 0.29] });
    this.body.add(torso.mesh({ receive: false }));

    // Long ears that stick out through the hat.
    for (const side of [-1, 1]) {
      const ear = new Builder()
        .add(ROUND, FUR, { at: [0, 0.36, 0], size: [0.12, 0.42, 0.075] })
        .add(ROUND, PINK, { at: [0, 0.36, 0.04], size: [0.07, 0.32, 0.05] })
        .mesh({ receive: false });
      ear.position.set(side * 0.15, 1.5, -0.05);
      this.ears.push(ear);
      this.body.add(ear);
    }

    for (const side of [-1, 1]) {
      const leg = new Builder()
        .add(BALL, FUR, { at: [0, -0.1, 0], size: [0.12, 0.16, 0.12] })
        .add(BALL, CREAM, { at: [0, -0.2, 0.1], size: [0.13, 0.07, 0.25] }) // big feet
        .mesh({ receive: false });
      leg.position.set(side * 0.16, 0.27, 0);
      const arm = new Builder().add(BALL, FUR, { at: [0, -0.16, 0], size: [0.09, 0.22, 0.09] }).mesh({ receive: false });
      arm.position.set(side * 0.31, 0.8, 0.02);
      this.legs.push(leg);
      this.arms.push(arm);
      this.body.add(leg, arm);
    }
    this.tail = new Builder().add(ROUND, CREAM, { at: [0, 0, -0.08], size: 0.15 }).mesh({ receive: false });
    this.tail.position.set(0, 0.42, -0.25);
    this.body.add(this.tail);
    this.group.add(this.body);

    // A soft spot on the ground that shows where a jump will land.
    this.shade = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 18).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#10313a', transparent: true, opacity: 0.28, depthWrite: false }),
    );
    scene.add(this.group, this.shade);
  }

  place(x: number, z: number, heading = Math.PI) {
    this.scene.add(this.group);
    this.shade.visible = true;
    this.at.set(x, terrainHeight(x, z), z);
    this.group.rotation.y = this.heading = heading;
    this.vx = this.vz = this.fall = this.flash = this.cheering = this.squash = 0;
    this.grounded = true;
    this.body.visible = true;
  }

  /** Sits in the boat: moves with it, facing the bow. */
  board(boat: THREE.Object3D) {
    boat.add(this.group);
    this.at.set(-0.75, 0.55, 0);
    this.group.rotation.y = this.heading = Math.PI / 2;
    this.shade.visible = false;
    this.body.visible = true;
    this.vx = this.vz = this.fall = this.flash = 0;
    this.grounded = true;
  }

  cheer = (seconds = 0.9) => void (this.cheering = seconds);
  blink = (seconds: number) => void (this.flash = seconds);
  get blinking() {
    return this.flash > 0;
  }
  bounce(speed: number) {
    this.fall = speed;
    this.grounded = false;
  }
  knock(x: number, z: number) {
    const long = Math.hypot(x, z) || 1;
    this.vx = (x / long) * 9;
    this.vz = (z / long) * 9;
    this.bounce(5);
  }

  move(dt: number, x: number, z: number, jump: boolean) {
    this.justJumped = this.justLanded = false;
    const long = Math.max(1, Math.hypot(x, z));
    const grip = Math.min(1, dt * (this.grounded ? 14 : 6));
    this.vx += ((x / long) * SPEED - this.vx) * grip;
    this.vz += ((z / long) * SPEED - this.vz) * grip;

    // Pip stays out of the sea: slides along the water's edge.
    const nextX = this.at.x + this.vx * dt;
    if (terrainHeight(nextX, this.at.z) > 0.08) this.at.x = nextX;
    else this.vx = 0;
    const nextZ = this.at.z + this.vz * dt;
    if (terrainHeight(this.at.x, nextZ) > 0.08) this.at.z = nextZ;
    else this.vz = 0;
    this.solids.push(this.at, RADIUS, 1.4);

    this.sinceAsk = jump ? 0 : this.sinceAsk + dt;
    this.sinceGround = this.grounded ? 0 : this.sinceGround + dt;
    if (this.sinceAsk < 0.12 && this.sinceGround < 0.1 && this.fall <= 0) {
      this.fall = JUMP;
      this.grounded = false;
      this.justJumped = true;
      this.sinceAsk = 1;
      this.sinceGround = 1;
      this.squash = -0.2;
    }

    const floor = this.floor();
    if (this.grounded && this.at.y - floor < 0.4) {
      this.at.y = floor; // follows slopes and low steps
      this.fall = 0;
    } else {
      this.grounded = false;
      this.fall -= GRAVITY * dt;
      this.at.y += this.fall * dt;
      if (this.fall <= 0 && this.at.y <= floor) {
        this.at.y = floor;
        this.justLanded = this.fall < -4;
        if (this.justLanded) this.squash = 0.22;
        this.fall = 0;
        this.grounded = true;
      }
    }
    this.shade.position.set(this.at.x, this.floor() + 0.04, this.at.z);
    this.shade.scale.setScalar(Math.max(0.5, 1 - (this.at.y - floor) * 0.2));

    if (Math.hypot(x, z) > 0.1) this.heading = Math.atan2(x, z);
  }

  private floor() {
    const land = terrainHeight(this.at.x, this.at.z);
    const solid = this.solids.under(this.at.x, this.at.z, this.at.y);
    return solid ? Math.max(land, solid.top) : land;
  }

  animate(dt: number) {
    let turn = this.heading - this.group.rotation.y;
    turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
    this.group.rotation.y += turn * Math.min(1, dt * 14);

    const pace = Math.hypot(this.vx, this.vz) / SPEED;
    this.stride += dt * (3 + pace * 13);
    const swing = Math.sin(this.stride);
    this.cheering = Math.max(0, this.cheering - dt);
    this.squash += (0 - this.squash) * Math.min(1, dt * 11);
    this.body.scale.set(1 + this.squash * 0.6, 1 - this.squash, 1 + this.squash * 0.6);
    this.body.position.y = this.grounded ? Math.abs(swing) * 0.2 * pace + (1 - pace) * Math.sin(this.stride) * 0.012 : 0;
    this.body.rotation.x = pace * 0.12;
    this.body.rotation.z = swing * 0.05 * pace;
    this.tail.rotation.y = Math.sin(this.stride * 0.8) * 0.3;
    // The ears stream back at a run, fly up on the way down, and twitch at rest.
    const back = this.grounded ? -0.12 - pace * 0.5 + swing * 0.1 * pace : THREE.MathUtils.clamp(this.fall * -0.05, -0.6, 0.25);
    this.ears.forEach((ear, i) => {
      const side = i ? 1 : -1;
      const twitch = pace < 0.1 && Math.sin(this.stride * 0.5 + i * 2) > 0.96 ? 0.18 : 0;
      ear.rotation.x += (back - ear.rotation.x) * Math.min(1, dt * 12);
      ear.rotation.z = -side * (0.16 + twitch);
    });
    this.legs.forEach((leg, i) => (leg.rotation.x = this.grounded ? (i ? 1 : -1) * swing * 0.95 * pace : i ? 0.6 : -0.5));
    this.arms.forEach((arm, i) => {
      const side = i ? 1 : -1;
      if (this.cheering > 0) arm.rotation.set(0, 0, side * (2.6 + Math.sin(this.stride * 3) * 0.25));
      else if (!this.grounded) arm.rotation.set(0, 0, side * 1.7);
      else arm.rotation.set(-side * swing * 0.9 * pace, 0, side * 0.35);
    });

    this.flash = Math.max(0, this.flash - dt);
    this.body.visible = this.flash === 0 || Math.floor(this.flash * 12) % 2 === 0;
  }
}
