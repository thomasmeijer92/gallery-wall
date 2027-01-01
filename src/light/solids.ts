import type { Triple } from "./triple";

export interface Solid {
  readonly min: Triple;
  readonly max: Triple;
}

/** Parts of one piece of furniture. A ray that misses the whole piece skips its parts. */
export interface SolidGroup {
  readonly whole: Solid;
  readonly parts: readonly Solid[];
}

export function groupSolids(pieces: readonly (readonly Solid[])[]): readonly SolidGroup[] {
  return pieces.filter((parts) => parts.length > 0).map((parts) => ({ whole: around(parts), parts }));
}

/** Whether something stands on the ray before it has gone `far` times its own length. */
export function isBlocked(groups: readonly SolidGroup[], from: Triple, ray: Triple, far: number): boolean {
  const [ix, iy, iz] = [1 / ray[0], 1 / ray[1], 1 / ray[2]];
  for (const { whole, parts } of groups) {
    if (!crosses(whole, from, ix, iy, iz, far)) continue;
    if (parts.length === 1) return true;
    for (const part of parts) if (crosses(part, from, ix, iy, iz, far)) return true;
  }
  return false;
}

/** This runs millions of times for one room, so it stops at the first axis that rules the block out. */
function crosses({ min, max }: Solid, from: Triple, ix: number, iy: number, iz: number, far: number): boolean {
  const x1 = (min[0] - from[0]) * ix;
  const x2 = (max[0] - from[0]) * ix;
  let enter = Math.max(0, x1 < x2 ? x1 : x2);
  let leave = Math.min(far, x1 < x2 ? x2 : x1);
  if (enter >= leave) return false;
  const y1 = (min[1] - from[1]) * iy;
  const y2 = (max[1] - from[1]) * iy;
  enter = Math.max(enter, y1 < y2 ? y1 : y2);
  leave = Math.min(leave, y1 < y2 ? y2 : y1);
  if (enter >= leave) return false;
  const z1 = (min[2] - from[2]) * iz;
  const z2 = (max[2] - from[2]) * iz;
  return Math.max(enter, z1 < z2 ? z1 : z2) < Math.min(leave, z1 < z2 ? z2 : z1);
}

function around(parts: readonly Solid[]): Solid {
  const least = (axis: 0 | 1 | 2) => Math.min(...parts.map(({ min }) => min[axis]));
  const most = (axis: 0 | 1 | 2) => Math.max(...parts.map(({ max }) => max[axis]));
  return { min: [least(0), least(1), least(2)], max: [most(0), most(1), most(2)] };
}
