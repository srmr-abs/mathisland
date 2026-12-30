// Loading files. Put them in src/assets and import them with ?url at the end:
//
//   import shipUrl from './assets/ship.glb?url';
//   const ship = await loadModel(shipUrl);
//   scene.add(ship.scene);

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { decode } from './sound';

export async function loadTexture(url: string) {
  const texture = await new THREE.TextureLoader().loadAsync(url);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export async function loadModel(url: string) {
  const loader = new GLTFLoader();
  loader.register((parser) => {
    // Loads a model's own textures as plain images. The default way is blocked on some hosts.
    parser.textureLoader = new THREE.TextureLoader(parser.options.manager);
    return { name: 'plain-image-textures' };
  });
  return loader.parseAsync(await bytes(url), '');
}

export const loadSound = async (url: string) => decode(await bytes(url));

async function bytes(url: string): Promise<ArrayBuffer> {
  // The one-page build holds files as data: links, which some hosts do not let a page fetch.
  if (url.startsWith('data:')) {
    const text = atob(url.slice(url.indexOf(',') + 1));
    return Uint8Array.from(text, (char) => char.charCodeAt(0)).buffer;
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url}: ${response.status}`);
  return response.arrayBuffer();
}
