import type { Room } from "../design/design";
import type { Triple } from "../light/triple";
import type { Hem } from "./curtain";
import { rugPlace } from "./decor";
import { CABINET, cotPlace } from "./furniture";
import { legsOf, seatPlace } from "./seat";
import type { ShadowLayer } from "./SoftShadow";

/** The spot where something touches the surface under it. */
export interface Footprint {
  readonly place: Triple;
  readonly width: number;
  readonly depth: number;
  readonly radius: number;
  readonly layers: readonly ShadowLayer[];
}

export function footprintsIn(room: Room, cabinets: readonly number[], hem: Hem | null): readonly Footprint[] {
  const { left, right, back, front, post } = cotPlace(room);
  const legs = [left, right - post].flatMap((x) =>
    [back, front - post].map(
      (z): Footprint => ({
        place: [x + post / 2, 0, z + post / 2],
        width: post,
        depth: post,
        radius: 1,
        layers: [
          { shift: [0.2, 0], inset: 0, blur: 0.6, dark: 0.5 },
          { shift: [1.6, 0], inset: 0, blur: 3, dark: 0.3 },
        ],
      }),
    ),
  );
  const cupboards = cabinets.map(
    (from): Footprint => ({
      place: [room.wallWidth - CABINET.depth / 2, 0, from + CABINET.width / 2],
      width: CABINET.depth,
      depth: CABINET.width,
      radius: 0.5,
      layers: [
        { shift: [0, 0], inset: 0, blur: 0.6, dark: 0.5 },
        { shift: [0, 0], inset: 0.5, blur: 4, dark: 0.22 },
      ],
    }),
  );
  const { centre, radius, top } = rugPlace(room);
  const rug: Footprint = {
    place: centre,
    width: 2 * radius,
    depth: 2 * radius,
    radius,
    layers: [{ shift: [0.5, 0], inset: 0.2, blur: 1.1, dark: 0.4 }],
  };
  const seat = seatPlace(room);
  const seatLegs = (seat ? legsOf(seat) : []).map(({ at: [x, y, z], radius: thick }): Footprint => {
    const isOnRug = Math.hypot(x - centre[0], z - centre[2]) < radius;
    return {
      place: [x, isOnRug ? top : y, z],
      width: 2 * thick,
      depth: 2 * thick,
      radius: thick,
      layers: [
        { shift: [0.2, 0], inset: 0, blur: 0.6, dark: 0.45 },
        { shift: [1.2, 0], inset: 0, blur: 1 + thick, dark: 0.25 },
      ],
    };
  });
  return [...legs, ...cupboards, ...(hem ? [underCurtain(hem)] : []), rug, ...seatLegs];
}

/** The hem hangs just above the floor, so its shadow is soft from the start. */
function underCurtain({ away, swing, from, to }: Hem): Footprint {
  return {
    place: [away, 0, (from + to) / 2],
    width: 2 * swing,
    depth: to - from,
    radius: 1,
    layers: [
      { shift: [0.4, 0], inset: 0, blur: 1.4, dark: 0.34 },
      { shift: [1.5, 0], inset: 0, blur: 4, dark: 0.2 },
    ],
  };
}
