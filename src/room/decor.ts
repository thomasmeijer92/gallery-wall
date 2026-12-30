import { insideOf } from "../design/cot";
import { centreOf, socketsOf, type Room } from "../design/design";
import { plus, type Triple } from "../light/triple";
import type { FinishName } from "./finishes";
import { CABINET, cotPlace } from "./furniture";
import { seatPlace } from "./seat";
import { turned, type Ring } from "./shapes";
import type { Part, Surface } from "./surface";

const UP: Triple = [0, 1, 0];
const INTO_ROOM: Triple = [0, 0, 1];
const FROM_RIGHT_WALL: Triple = [-1, 0, 0];

const KNOB = { height: 55, fromMiddle: 4.2 };
const KNOB_RINGS: readonly Ring[] = [
  { radius: 0.8, out: 0, tilt: 60, open: 0.6 },
  { radius: 0.8, out: 0.9, tilt: 60, open: 0.6 },
  { radius: 1.55, out: 1.3, tilt: 80 },
  { radius: 1.75, out: 1.9, tilt: 62 },
  { radius: 1.55, out: 2.5, tilt: 40 },
  { radius: 1, out: 2.85, tilt: 20 },
  { radius: 0, out: 2.95, tilt: 0 },
];

export function knobs(wall: number, from: number): readonly Surface[] {
  const middle = from + CABINET.width / 2;
  return [-KNOB.fromMiddle, KNOB.fromMiddle].map((shift) => ({
    finish: "cabinet",
    geometry: turned([wall - CABINET.depth, KNOB.height, middle + shift], FROM_RIGHT_WALL, KNOB_RINGS),
  }));
}

const SOCKET = { size: 8, height: 30, thick: 0.9 };
/** A rim with a round hollow behind it. */
const SOCKET_RINGS: readonly Ring[] = [
  { radius: 2.5, out: 0.85, tilt: 60 },
  { radius: 2.35, out: 1.05, tilt: 20 },
  { radius: 2.15, out: 1.05, tilt: 0 },
  { radius: 2.15, out: 1.04, tilt: -70, open: 0.55 },
  { radius: 2.1, out: 0.93, tilt: -40, open: 0.5 },
  { radius: 1.5, out: 0.93, tilt: 0, open: 0.62 },
  { radius: 0, out: 0.93, tilt: 0, open: 0.74 },
];

/** The double sockets on the wall that holds the frames. */
export function sockets(room: Room): { readonly plates: readonly Part[]; readonly holes: readonly Surface[] } {
  const { size, height, thick } = SOCKET;
  const middles = socketsOf(room).flatMap((x) => [x - size / 2, x + size / 2]);
  return {
    plates: middles.map((x) => ({
      min: [x - size / 2 + 0.03, height - size / 2, 0],
      max: [x + size / 2 - 0.03, height + size / 2, thick],
      finish: "socket",
      radius: 0.4,
    })),
    holes: middles.map((x) => ({
      finish: "socket",
      geometry: turned([x, height, 0], INTO_ROOM, SOCKET_RINGS, 32),
    })),
  };
}

const LAMP_RINGS: readonly Ring[] = [
  { radius: 4.6, out: 0, tilt: 90 },
  { radius: 4.6, out: 0.8, tilt: 70 },
  { radius: 4.2, out: 1.2, tilt: 20 },
  { radius: 2.4, out: 1.3, tilt: 20, open: 0.7 },
  { radius: 2.1, out: 2.4, tilt: 85, open: 0.7 },
  { radius: 2.1, out: 9, tilt: 90, open: 0.45 },
  { radius: 2.1, out: 9, tilt: 180, open: 0.4 },
  { radius: 8.8, out: 8.4, tilt: 180, open: 0.7 },
  { radius: 9.3, out: 8.8, tilt: 110 },
  { radius: 9.1, out: 10.4, tilt: 78 },
  { radius: 7.9, out: 12.7, tilt: 58 },
  { radius: 5.8, out: 14.5, tilt: 38 },
  { radius: 3, out: 15.6, tilt: 18 },
  { radius: 0, out: 16, tilt: 0 },
];

const STACK: readonly { readonly radius: number; readonly finish: FinishName }[] = [
  { radius: 5.2, finish: "beech" },
  { radius: 4.5, finish: "socket" },
  { radius: 3.8, finish: "cabinet" },
  { radius: 3.1, finish: "beech" },
  { radius: 2.4, finish: "socket" },
];
const STACK_HEIGHT = 2;

const bead = (radius: number): readonly Ring[] => [
  { radius: radius - 0.8, out: 0, tilt: 160, open: 0.5 },
  { radius: radius - 0.2, out: 0.4, tilt: 120, open: 0.7 },
  { radius, out: 1, tilt: 90 },
  { radius: radius - 0.2, out: 1.6, tilt: 60 },
  { radius: radius - 0.8, out: 2, tilt: 20, open: 0.8 },
  { radius: 0, out: 2, tilt: 0, open: 0.6 },
];

/** A night light and a stack of wooden rings on the cabinets. */
export function ornaments(wall: number, places: readonly number[]): readonly Surface[] {
  const x = wall - CABINET.depth / 2;
  const top = CABINET.height;
  const [first, second] = places;
  const lamp: readonly Surface[] =
    first === undefined ? [] : [{ finish: "socket", geometry: turned([x, top, first + 18], UP, LAMP_RINGS, 36) }];
  const stack: readonly Surface[] =
    second === undefined
      ? []
      : STACK.map(({ radius, finish }, i) => ({
          finish,
          geometry: turned([x - 2, top + i * STACK_HEIGHT, second + 22], UP, bead(radius), 32),
        }));
  return [...lamp, ...stack];
}

const BOOKS: readonly { readonly finish: FinishName; readonly length: number; readonly width: number; readonly thick: number }[] = [
  { finish: "cover", length: 24, width: 19, thick: 2.6 },
  { finish: "matchingCover", length: 21.5, width: 17, thick: 2 },
  { finish: "cabinet", length: 19, width: 15, thick: 1.6 },
];

/** A stack of picture books, with paper between their covers. */
export function books(wall: number, places: readonly number[]): readonly Part[] {
  const [first] = places;
  if (first === undefined) return [];
  const back = wall - CABINET.depth / 2 + 11;
  const middle = first + 52;
  let y = CABINET.height;
  return BOOKS.flatMap(({ finish, length, width, thick }) => {
    const [low, high] = [y, y + thick];
    y = high;
    const [x0, x1] = [back - width, back];
    const [z0, z1] = [middle - length / 2, middle + length / 2];
    return [
      { min: [x0, low, z0], max: [x1, low + 0.3, z1], finish },
      { min: [x0, high - 0.3, z0], max: [x1, high, z1], finish },
      { min: [x1 - 0.3, low, z0], max: [x1, high, z1], finish },
      { min: [x0 + 0.5, low + 0.3, z0 + 0.5], max: [x1 - 0.3, high - 0.3, z1 - 0.5], finish: "sheet" },
    ] satisfies readonly Part[];
  });
}

const RUG = { radius: 68, thick: 1.4, fromWall: 118, clear: 3 };
/** The front legs of a chair stand on the rug, and its back legs on the floor. */
const FROM_CHAIR = { x: 12, z: 26 };
const RUG_SEGMENTS = 72;

/**
 * The rug lies under the chair, or else in front of the cot. It stays clear of the walls and of the legs of the cot, or
 * of its whole front when the lowest rail lies on the floor.
 * Next to a cot that reaches further into the room than the chair, it stays small enough to fit beside it.
 */
export function rugPlace(room: Room) {
  const { left, right, front, post } = cotPlace(room);
  const foot = insideOf(room.cot).bottomRail > RUG.thick ? post : right - left;
  const seat = seatPlace(room);
  const [wantedX, wantedZ] = seat
    ? [seat.chair.x + FROM_CHAIR.x, seat.chair.z + FROM_CHAIR.z]
    : [centreOf(room) + Math.min(RUG.radius, room.wallWidth / 4) * 0.35, RUG.fromWall];
  const isBesideCot = seat !== null && front > seat.chair.z;
  const end = isBesideCot ? left : room.wallWidth - CABINET.depth;
  const radius = Math.min(RUG.radius, room.wallWidth / 4, end / 2 - RUG.clear);
  const around = radius + RUG.clear;
  const x = Math.max(around, Math.min(wantedX, end - around));
  const beside = Math.min(...[left, right - foot].map((at) => Math.max(0, at - x, x - at - foot)));
  const past = front + Math.sqrt(Math.max(0, around ** 2 - beside ** 2));
  return { centre: [x, 0, isBesideCot ? wantedZ : Math.max(wantedZ, past)] as const satisfies Triple, radius, top: RUG.thick };
}

export function rug(room: Room): Surface {
  const { centre, radius, top } = rugPlace(room);
  const flat = [0.98, 0.88, 0.76, 0.62, 0.48, 0.34, 0.2, 0].map((share): Ring => ({ radius: radius * share, out: 0, tilt: 0 }));
  const edge: readonly Ring[] = [
    { radius, out: -top, tilt: 90, open: 0.6 },
    { radius, out: -top * 0.4, tilt: 70, open: 0.85 },
  ];
  const rings = [...edge, ...flat];
  return {
    finish: "rug",
    geometry: turned(plus(centre, UP, top), UP, rings, RUG_SEGMENTS),
    grid: { columns: RUG_SEGMENTS + 1, rows: rings.length, isRound: true },
  };
}
