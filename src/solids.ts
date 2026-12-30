// Things to stand on and bump into. The ground itself comes from layout.ts.

export interface Solid {
  x: number;
  z: number;
  /** Half sizes of a box. A disc has the same number in both, and `round` set. */
  hw: number;
  hd: number;
  round: boolean;
  top: number;
  bottom: number;
  on: boolean;
}

const STEP = 0.38; // edges lower than this are walked up without a jump

export class Solids {
  readonly list: Solid[] = [];

  box(x: number, z: number, hw: number, hd: number, top: number, bottom = -4) {
    return this.put({ x, z, hw, hd, round: false, top, bottom, on: true });
  }
  disc(x: number, z: number, r: number, top: number, bottom = -4) {
    return this.put({ x, z, hw: r, hd: r, round: true, top, bottom, on: true });
  }
  private put(solid: Solid) {
    this.list.push(solid);
    return solid;
  }

  /** The highest solid under a point that feet at `y` can stand on. */
  under(x: number, z: number, y: number, reach = 0.2): Solid | null {
    let best: Solid | null = null;
    for (const s of this.list) {
      if (!s.on || s.top > y + STEP || (best && s.top <= best.top)) continue;
      const dx = Math.abs(x - s.x);
      const dz = Math.abs(z - s.z);
      const inside = s.round ? dx * dx + dz * dz < (s.hw + reach) ** 2 : dx < s.hw + reach && dz < s.hd + reach;
      if (inside) best = s;
    }
    return best;
  }

  /** Pushes a body out of walls. Changes `at` in place. */
  push(at: { x: number; y: number; z: number }, radius: number, tall: number) {
    for (const s of this.list) {
      if (!s.on || s.top <= at.y + STEP || s.bottom >= at.y + tall) continue;
      const dx = at.x - s.x;
      const dz = at.z - s.z;
      if (s.round) {
        const gap = Math.hypot(dx, dz);
        const room = s.hw + radius;
        if (gap >= room) continue;
        if (gap < 0.001) at.x += room;
        else {
          at.x = s.x + (dx / gap) * room;
          at.z = s.z + (dz / gap) * room;
        }
      } else {
        const inX = s.hw + radius - Math.abs(dx);
        const inZ = s.hd + radius - Math.abs(dz);
        if (inX <= 0 || inZ <= 0) continue;
        if (inX < inZ) at.x += dx < 0 ? -inX : inX;
        else at.z += dz < 0 ? -inZ : inZ;
      }
    }
  }
}
