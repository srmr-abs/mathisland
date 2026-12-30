// The sea. It reads the depth of the water from a small picture of the island, for the pale shallows and the foam.

import * as THREE from 'three';
import { terrainHeight } from './layout';
import { clock } from './paint';

const AREA = { x: -32, z: -32, width: 64, depth: 64 };

function depthPicture() {
  const width = 128;
  const height = 128;
  const data = new Uint8Array(width * height * 4);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const h = terrainHeight(AREA.x + ((i + 0.5) / width) * AREA.width, AREA.z + ((j + 0.5) / height) * AREA.depth);
      data[(j * width + i) * 4] = Math.max(0, Math.min(255, ((h + 3) / 4) * 255));
      data[(j * width + i) * 4 + 3] = 255;
    }
  }
  const picture = new THREE.DataTexture(data, width, height);
  picture.minFilter = picture.magFilter = THREE.LinearFilter;
  picture.needsUpdate = true;
  return picture;
}

export function createWater(scene: THREE.Scene, haze: THREE.Color) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uDepth: { value: depthPicture() },
      uHaze: { value: haze },
      uTime: clock,
      uDeep: { value: new THREE.Color('#0b7fa6') },
      uShallow: { value: new THREE.Color('#4fe0d2') },
    },
    vertexShader: `varying vec3 vAt; varying float vFar;
      uniform float uTime;
      void main() {
        vec4 at = modelMatrix * vec4(position, 1.0);
        at.y += 0.06 * sin(at.x * 0.5 + uTime) + 0.05 * sin(at.z * 0.7 + uTime * 1.3);
        vAt = at.xyz;
        vec4 seen = viewMatrix * at;
        vFar = -seen.z;
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: `uniform sampler2D uDepth; uniform vec3 uHaze; uniform vec3 uDeep; uniform vec3 uShallow; uniform float uTime;
      varying vec3 vAt; varying float vFar;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec2 uv = (vAt.xz - vec2(${AREA.x.toFixed(1)}, ${AREA.z.toFixed(1)})) / vec2(${AREA.width.toFixed(1)}, ${AREA.depth.toFixed(1)});
        float land = texture2D(uDepth, clamp(uv, 0.0, 1.0)).r * 4.0 - 3.0;
        float deep = clamp(-land / 2.8, 0.0, 1.0);
        float ripple = noise(vAt.xz * 0.9 + vec2(uTime * 0.5, uTime * 0.3)) * noise(vAt.xz * 1.7 - vec2(uTime * 0.4, 0.0));
        vec3 tint = mix(uShallow, uDeep, smoothstep(0.05, 0.85, deep));
        tint += 0.16 * smoothstep(0.42, 0.62, ripple);
        float wander = noise(vAt.xz * 1.3 + uTime * 0.2) * 0.12;
        float wave = fract(deep * 3.2 + uTime * 0.16 + wander);
        float foam = smoothstep(0.86, 0.97, wave) * smoothstep(0.62, 0.1, deep);
        foam = max(foam, smoothstep(0.10, 0.04, deep + wander * 0.5));
        tint = mix(tint, vec3(1.0), foam * 0.85);
        float away = smoothstep(45.0, 170.0, vFar);
        gl_FragColor = vec4(mix(tint, uHaze, away), mix(0.72, 0.97, smoothstep(0.0, 0.5, deep)) + foam * 0.2);
        #include <colorspace_fragment>
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 100, 100).rotateX(-Math.PI / 2), material);
  sea.renderOrder = 1;
  scene.add(sea);
}
