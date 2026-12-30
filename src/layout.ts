// The shape of the island. North is -z, away from the camera. Water is at y = 0.

export const ISLE = { rx: 9.5, rz: 12.5, h: 1.1 };
/** Where the broken boat lies, on the north beach. */
export const BOAT = { x: 0, z: -10.2 };
/** Where the number crates may land. */
export const CRATE_SPOTS: [number, number][] = [
  [-4, -4.8], [0, -5.4], [4, -4.8],
  [-4.3, -0.6], [4.3, -0.6],
  [-4, 3.6], [0, 5.4], [4, 3.6],
];

export const smooth = (from: number, to: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function terrainHeight(x: number, z: number) {
  const dx = x / ISLE.rx;
  const dz = z / ISLE.rz;
  const angle = Math.atan2(dz, dx);
  const n = Math.hypot(dx, dz) / (1 + 0.05 * Math.sin(3 * angle + 1) + 0.035 * Math.sin(5 * angle + 2));
  if (n < 0.72) return ISLE.h + 0.12 * Math.sin(x * 0.7 + 1) * Math.cos(z * 0.6);
  if (n < 1.05) return mix(ISLE.h, -0.5, smooth(0.72, 1.05, n));
  return mix(-0.5, -3, smooth(1.05, 1.7, n));
}
