import type { Room } from "../design/design";
import type { Triple } from "../light/triple";
import { rugPlace } from "./decor";
import { CABINET, cotPlace } from "./furniture";
import type { ShadowLayer } from "./SoftShadow";

/** The spot where something touches the surface under it. */
export interface Footprint {
  readonly place: Triple;
  readonly width: number;
  readonly depth: number;
  readonly radius: number;
  readonly layers: readonly ShadowLayer[];
}

export function footprintsIn(room: Room, cabinets: readonly number[]): readonly Footprint[] {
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
  const { centre, radius } = rugPlace(room);
  const rug: Footprint = {
    place: centre,
    width: 2 * radius,
    depth: 2 * radius,
    radius,
    layers: [{ shift: [0.5, 0], inset: 0.2, blur: 1.1, dark: 0.4 }],
  };
  return [...legs, ...cupboards, rug];
}
