// The sky and the light. The day moves from noon to sunset as the boat gets mended.

import * as THREE from 'three';
import { BALL, Builder, between, clock } from './paint';

interface Mood {
  top: string;
  horizon: string;
  sun: string;
  light: number;
  sky: string;
  ground: string;
  fill: number;
  stars: number;
}

const MOODS: Mood[] = [
  { top: '#1f9be0', horizon: '#c4f0ee', sun: '#fff1c9', light: 2.7, sky: '#d8f4ff', ground: '#b99c63', fill: 1.55, stars: 0 },
  { top: '#3d86c6', horizon: '#ffdca0', sun: '#ffd38a', light: 2.8, sky: '#ffe9c8', ground: '#a08055', fill: 1.4, stars: 0 },
  { top: '#3c4c9c', horizon: '#ff9f68', sun: '#ffb070', light: 2.6, sky: '#f4c0c0', ground: '#94655a', fill: 1.5, stars: 0.7 },
];

export class Sky {
  readonly sun = new THREE.DirectionalLight('#fff', 2.7);
  private readonly fill = new THREE.HemisphereLight('#fff', '#888', 1.5);
  private readonly fog = new THREE.Fog('#fff', 45, 170);
  private readonly dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private readonly clouds: THREE.Mesh[] = [];
  private readonly shine = new THREE.Vector3(9, 17, 8);
  private readonly mixed = { top: new THREE.Color(), horizon: new THREE.Color(), sun: new THREE.Color(), sky: new THREE.Color(), ground: new THREE.Color() };
  private readonly other = new THREE.Color();
  private day = 0;

  constructor(scene: THREE.Scene) {
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.05;
    Object.assign(this.sun.shadow.camera, { left: -15, right: 15, top: 16, bottom: -16, near: 1, far: 60 });
    this.sun.position.copy(this.shine);
    scene.fog = this.fog;

    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(180, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: this.mixed.top },
          uHorizon: { value: this.mixed.horizon },
          uSun: { value: this.mixed.sun },
          uStars: { value: 0 },
          uTime: clock,
        },
        vertexShader: `varying vec3 vWay;
          void main() { vWay = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uSun; uniform float uStars; uniform float uTime;
          varying vec3 vWay;
          float hash(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
          void main() {
            vec3 way = normalize(vWay);
            vec3 tint = mix(uHorizon, uTop, smoothstep(0.02, 0.55, way.y));
            float near = distance(way, normalize(vec3(-0.35, 0.2, -0.9)));
            tint += uSun * (smoothstep(0.075, 0.065, near) * 0.8 + 0.25 * smoothstep(0.7, 0.0, near));
            vec3 cell = floor(way * 70.0);
            float star = step(0.992, hash(cell)) * smoothstep(0.5, 0.1, length(fract(way * 70.0) - 0.5));
            tint += star * uStars * (0.6 + 0.4 * sin(uTime * 2.0 + cell.x));
            gl_FragColor = vec4(tint, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.dome.renderOrder = -10;
    this.dome.frustumCulled = false;
    scene.add(this.dome, this.sun, this.sun.target, this.fill);

    const cloudPaint = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false, emissive: '#aebfc6', emissiveIntensity: 0.55 });
    for (let i = 0; i < 9; i++) {
      const builder = new Builder();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        builder.add(BALL, '#ffffff', {
          at: [(p - puffs / 2) * 3.4, between(-0.3, 0.8), between(-1, 1)],
          size: [between(2.4, 3.6), between(1.3, 2), between(2, 3)],
          grain: 0.02,
        });
      }
      const cloud = builder.mesh({ material: cloudPaint, cast: false, receive: false });
      cloud.position.set(between(-80, 80), between(16, 34), between(-120, -60));
      this.clouds.push(cloud);
      scene.add(cloud);
    }
  }

  /** Colour of the far sea and sky, shared with the water. */
  get haze() {
    return this.fog.color;
  }

  /** `day` goes from 0 at noon to 1 at sunset. */
  update(dt: number, day: number) {
    this.day += (day - this.day) * Math.min(1, dt * 0.8);
    const place = this.day * (MOODS.length - 1);
    const i = Math.min(MOODS.length - 2, Math.floor(place));
    const from = MOODS[i];
    const to = MOODS[i + 1];
    const t = place - i;
    for (const key of ['top', 'horizon', 'sun', 'sky', 'ground'] as const) {
      this.mixed[key].set(from[key]).lerp(this.other.set(to[key]), t);
    }
    this.sun.color.copy(this.mixed.sun);
    this.sun.intensity = THREE.MathUtils.lerp(from.light, to.light, t);
    this.fill.color.copy(this.mixed.sky);
    this.fill.groundColor.copy(this.mixed.ground);
    this.fill.intensity = THREE.MathUtils.lerp(from.fill, to.fill, t);
    this.fog.color.copy(this.mixed.horizon);
    this.dome.material.uniforms.uStars.value = THREE.MathUtils.lerp(from.stars, to.stars, t);
    this.clouds.forEach((cloud, index) => {
      cloud.position.x += dt * (0.5 + (index % 3) * 0.25);
      if (cloud.position.x > 95) cloud.position.x = -95;
    });
  }
}
