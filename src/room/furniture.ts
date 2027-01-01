import { centreOf, type Room } from "../design/design";
import type { Triple } from "../light/triple";
import type { Part } from "./surface";

const COT = { post: 4.5, rail: 4.2, railDepth: 2.4, slat: 2, slatDepth: 1.3, every: 8.6, bottomRail: 20, fromWall: 3 };
const MATTRESS = { thick: 13, aboveRail: 2 };

/** Where the cot stands on the floor. */
export function cotPlace(room: Room) {
  const { width, depth } = room.cot;
  const left = centreOf(room) - width / 2;
  return { left, right: left + width, back: COT.fromWall, front: COT.fromWall + depth, post: COT.post };
}

export function cotParts(room: Room): readonly Part[] {
  const { height, mattress } = room.cot;
  const { post, rail, railDepth, slat, slatDepth, every } = COT;
  const { left, right, back, front } = cotPlace(room);
  const wood = (min: Triple, max: Triple, radius = 0.5): Part => ({ min, max, finish: "beech", radius });
  const underside = Math.max(0, mattress - MATTRESS.thick);
  const bottomRail = Math.min(COT.bottomRail, Math.max(0, underside - MATTRESS.aboveRail));
  const slatFrom = bottomRail + rail;
  const slatTo = height - rail;

  const posts = [left, right - post].flatMap((x) =>
    [back, front - post].map((z) => wood([x, 0, z], [x + post, height, z + post], 0.9)),
  );
  const long = [back, front - post].flatMap((z) => {
    const at = z + (post - railDepth) / 2;
    const slats = spread(left + post, right - post, every).map((x) =>
      wood([x - slat / 2, slatFrom, at + 0.5], [x + slat / 2, slatTo, at + 0.5 + slatDepth], 0),
    );
    return [
      wood([left + post, height - rail, at], [right - post, height, at + railDepth], 0.8),
      wood([left + post, bottomRail, at], [right - post, bottomRail + rail, at + railDepth]),
      ...slats,
    ];
  });
  const short = [left, right - post].flatMap((x) => {
    const at = x + (post - railDepth) / 2;
    const slats = spread(back + post, front - post, every).map((z) =>
      wood([at + 0.5, slatFrom, z - slat / 2], [at + 0.5 + slatDepth, slatTo, z + slat / 2], 0),
    );
    return [
      wood([at, height - rail, back + post], [at + railDepth, height, front - post], 0.8),
      wood([at, bottomRail, back + post], [at + railDepth, bottomRail + rail, front - post]),
      ...slats,
    ];
  });
  const bed: Part = {
    min: [left + post, underside, back + post],
    max: [right - post, mattress, front - post],
    finish: "sheet",
    radius: 3,
  };
  return [...posts, ...long, ...short, bed];
}

export const CABINET = { width: 80, height: 83, depth: 30, door: 1.8, gap: 0.35, plinth: 1 };
const BEHIND_COT = 74;
/** Further from the gallery wall they would be out of the picture. */
const MOST_FROM_WALL = 100;
/** Between a cot in the corner on the right and the first cabinet. */
const CLEAR = 5;

/** Where the cabinets start along the wall on the right: two side by side, or one in a small room. */
export function cabinetPlaces(room: Room): readonly number[] {
  const cot = cotPlace(room);
  const count = room.depth >= 2 * CABINET.width + 60 ? 2 : 1;
  const middle = Math.min(MOST_FROM_WALL, (room.depth - count * CABINET.width) / 2);
  const isInCorner = cot.right > room.wallWidth - CABINET.depth;
  const first = Math.max(COT.fromWall + BEHIND_COT, middle, isInCorner ? cot.front + CLEAR : 0);
  return Array.from({ length: count }, (_, i) => first + i * CABINET.width);
}

export function cabinetParts(wall: number, from: number): readonly Part[] {
  const { width, height, depth, door, gap, plinth } = CABINET;
  const front = wall - depth;
  const to = from + width;
  const middle = from + width / 2;
  const doors = [
    [from + gap, middle - gap / 2],
    [middle + gap / 2, to - gap],
  ] as const;
  return [
    { min: [front + door, plinth, from], max: [wall - 0.2, height, to], finish: "cabinet", radius: 0.3 },
    { min: [front + door + 3, 0, from + 1], max: [wall - 2, plinth, to - 1], finish: "cabinet" },
    ...doors.map(
      ([near, far]): Part => ({
        min: [front, plinth + 0.6, near],
        max: [front + door, height - 0.8, far],
        finish: "cabinet",
        radius: 0.35,
      }),
    ),
  ];
}

function spread(from: number, to: number, every: number): readonly number[] {
  const count = Math.max(1, Math.round((to - from) / every) - 1);
  return Array.from({ length: count }, (_, i) => from + ((to - from) * (i + 1)) / (count + 1));
}
