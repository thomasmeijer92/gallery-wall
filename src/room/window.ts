import type { Room, RoomWindow } from "../design/design";
import { SLAT, type WindowOpening } from "../light/windowOpening";
import { cotPlace } from "./furniture";
import type { Part } from "./surface";

/** The window sits this far back in the wall. */
export const REVEAL = 16;
const FRAME = { depth: 7, border: 6.5, post: 10, rail: 9, railAt: 0.34 };
const BLIND = { covers: 0.48, inset: 1.5, from: -3 - SLAT.depth, to: -3, slat: 0.32, stack: 9, stackEvery: 0.75, tape: 2.6 };
/** With no nose at all, the front of the sill would lie in the wall and show through it. */
const SILL = { thick: 3, nose: 4, leastNose: 0.3, wider: 3 };

export function openingOf({ from, width, sill, height }: RoomWindow): WindowOpening {
  const top = sill + height;
  return { near: from, far: from + width, bottom: sill, top, blind: top - height * BLIND.covers };
}

/** The places where light passes: glass between the border, the post in the middle, and the rail of the turning part. */
export function glassOf({ near, far, bottom, top }: WindowOpening) {
  const middle = (near + far) / 2;
  const rail = bottom + (top - bottom) * FRAME.railAt;
  return {
    near: near + FRAME.border,
    far: far - FRAME.border,
    bottom: bottom + FRAME.border,
    top: top - FRAME.border,
    post: [middle - FRAME.post / 2, middle + FRAME.post / 2] as const,
    rail: [rail - FRAME.rail / 2, rail + FRAME.rail / 2] as const,
  };
}

/** How far the sill reaches into the room. A cot right in front of it, or frames in the same corner, leave less space. */
export function sillNose(room: Room, { near, bottom }: WindowOpening): number {
  const { left, front } = cotPlace(room);
  const isBehindCot = front > near - SILL.wider && room.cot.height > bottom - SILL.thick;
  const isBesideFrames = near < 2 * SILL.wider && room.cot.height < bottom;
  const space = isBehindCot ? left : isBesideFrames ? room.from : SILL.nose;
  return Math.max(SILL.leastNose, Math.min(space, SILL.nose));
}

export function windowParts(opening: WindowOpening, nose = SILL.nose): readonly Part[] {
  const { near, far, bottom, top, blind } = opening;
  const glass = glassOf(opening);
  const [back, front] = [-REVEAL - FRAME.depth, -REVEAL];
  const bar = (y0: number, y1: number, z0: number, z1: number): Part => ({
    min: [back, y0, z0],
    max: [front, y1, z1],
    finish: "windowFrame",
    radius: 0.4,
  });
  const slat = (y: number): Part => ({
    min: [BLIND.from, y, near + BLIND.inset],
    max: [BLIND.to, y + BLIND.slat, far - BLIND.inset],
    finish: "blind",
  });
  const slats = Math.floor((top - 4 - blind - BLIND.stack * BLIND.stackEvery) / SLAT.every);
  const width = far - near;
  return [
    bar(bottom, glass.bottom, near, far),
    bar(glass.top, top, near, far),
    bar(glass.bottom, glass.top, near, glass.near),
    bar(glass.bottom, glass.top, glass.far, far),
    bar(glass.bottom, glass.top, glass.post[0], glass.post[1]),
    bar(glass.rail[0], glass.rail[1], glass.post[1], glass.far),
    {
      min: [-REVEAL, bottom - SILL.thick, near - SILL.wider],
      max: [bottom > 0 ? nose : 0, bottom, far + SILL.wider],
      finish: "paint",
      radius: 0.5,
    },
    { min: [BLIND.from - 1, top - 5, near + 1], max: [BLIND.to + 1, top - 0.5, far - 1], finish: "blind", radius: 0.4 },
    { min: [BLIND.from, blind - 2.2, near + BLIND.inset], max: [BLIND.to, blind, far - BLIND.inset], finish: "blind", radius: 0.4 },
    ...Array.from({ length: BLIND.stack }, (_, i) => slat(blind + i * BLIND.stackEvery)),
    ...Array.from({ length: Math.max(0, slats) }, (_, i) => slat(top - 5 - (i + 1) * SLAT.every)),
    ...[0.16, 0.84].map(
      (share): Part => ({
        min: [BLIND.to + 0.1, blind, near + width * share - BLIND.tape / 2],
        max: [BLIND.to + 0.25, top - 5, near + width * share + BLIND.tape / 2],
        finish: "blind",
      }),
    ),
  ];
}
