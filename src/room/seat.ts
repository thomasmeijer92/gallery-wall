import type { Room } from "../design/design";
import { LEAST_CLEARANCE } from "../design/limits";
import type { Piece } from "../light/solids";
import { plus, turnedBy, unit, type Triple } from "../light/triple";
import { CURTAIN_REACH } from "./curtain";
import type { FinishName } from "./finishes";
import { cotPlace } from "./furniture";
import { evenly, turned, type Ring } from "./shapes";
import type { Part, Surface } from "./surface";

const UP: Triple = [0, 1, 0];

/** Measured from the middle of the chair, with its front towards positive z. */
const CHAIR = { side: 33.5, front: 37, turn: Math.PI / 6, seat: 44, arm: 57 };
/** Where the legs start. */
const LEGS = { left: -32.5, right: 28.5, front: 31, back: -26, thick: 4 };
/** The cushion against the back. The one on the seat starts in front of it. */
const BACK = { front: -16.5, thick: 12, height: 36, lean: -0.2 };
const TABLE = { radius: 22, height: 49, fromWall: 4, legsAt: 17, leg: 0.7, barAt: 13 };
const CLEAR = { ofCurtain: 1.5, ofCot: 4, ofTable: 2, inFront: 25 };
/** How far the cushion sinks between the rails, so that its round edge leaves no slit above them. */
const SUNK = 0.9;
/** Further apart, a chair and a table no longer belong together. */
const MOST_APART = 44;

export interface Seat {
  readonly chair: { readonly x: number; readonly z: number; readonly turn: number };
  readonly table: { readonly x: number; readonly z: number };
}

/**
 * An easy chair and a small table stand between the window and the cot, if the room has space for them. Above a low cot
 * the frames can hang so low that the chair would hide one, so then it stays away.
 */
export function seatPlace(room: Room): Seat | null {
  const { left } = cotPlace(room);
  const { side, front, turn } = CHAIR;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const [halfWidth, halfDepth] = [side * cos + front * sin, side * sin + front * cos];
  const x = CURTAIN_REACH + CLEAR.ofCurtain + halfWidth;
  const table = {
    x: Math.min(left - CLEAR.ofCot - TABLE.radius, x + MOST_APART),
    z: TABLE.fromWall + TABLE.radius,
  };
  const z = table.z + (side + CLEAR.ofTable + TABLE.radius - (table.x - x) * cos) / sin;
  const hasSpace = x + halfWidth + CLEAR.ofCot <= left && z + halfDepth + CLEAR.inFront <= room.depth;
  const isUnderFrames = CHAIR.seat + BACK.height <= room.cot.height + LEAST_CLEARANCE;
  return hasSpace && isUnderFrames ? { chair: { x, z, turn }, table } : null;
}

export function chairPiece({ chair: { x, z, turn } }: Seat): Piece<Part> {
  const foot = turnedBy([x, 0, z], -turn);
  const { side, front, seat, arm } = CHAIR;
  const { left, right, thick } = LEGS;
  const part = (finish: FinishName, radius: number, min: Triple, max: Triple, lean = 0): Part => ({
    min: plus(foot, min),
    max: plus(foot, max),
    finish,
    radius,
    lean,
  });
  const wood = (min: Triple, max: Triple, radius = 0.6) => part("beech", radius, min, max);
  const [low, high] = [seat - 20, seat - 14];
  const rail = { from: 0.8, to: thick - 0.8 };
  return {
    turn,
    parts: [
      ...chairLegs().map(([x, , z]) => wood([x, 0, z], [x + thick, arm - 3, z + thick])),
      ...[-side, side - 7].map((x) => wood([x, arm - 3, 8 - front], [x + 7, arm, front], 1.4)),
      ...[left, right].map((x) => wood([x + rail.from, low, LEGS.back + thick], [x + rail.to, high, LEGS.front])),
      ...[LEGS.front, LEGS.back].map((z) => wood([left + thick, low, z + rail.from], [right, high, z + rail.to])),
      part("boucle", 5, [left + thick, high - SUNK, BACK.front + 0.3], [right, seat, front - 1]),
      part("boucle", 5, [left + thick, seat - 13, BACK.front - BACK.thick], [right, seat + BACK.height, BACK.front], BACK.lean),
    ],
  };
}

function chairLegs(): readonly Triple[] {
  return [LEGS.left, LEGS.right].flatMap((x) => [LEGS.front, LEGS.back].map((z): Triple => [x, 0, z]));
}

/** Where the legs of the chair and the table touch the floor. */
export function legsOf({ chair, table }: Seat): readonly { readonly at: Triple; readonly radius: number }[] {
  const half = LEGS.thick / 2;
  return [
    ...chairLegs().map((leg) => ({
      at: plus([chair.x, 0, chair.z], turnedBy(plus(leg, [half, 0, half]), chair.turn)),
      radius: half,
    })),
    ...tableLegs(table).flat().map((at) => ({ at, radius: TABLE.leg })),
  ];
}

const TRAY_RINGS: readonly Ring[] = [
  { radius: 0, out: 0, tilt: 180 },
  { radius: 21.4, out: 0, tilt: 180 },
  { radius: 22, out: 0.5, tilt: 100 },
  { radius: 22, out: 3, tilt: 80 },
  { radius: 21.7, out: 3.2, tilt: 0 },
  { radius: 21.4, out: 3, tilt: -80, open: 0.8 },
  { radius: 21.3, out: 1, tilt: -60, open: 0.55 },
  { radius: 20.6, out: 0.7, tilt: 0, open: 0.7 },
  { radius: 12, out: 0.7, tilt: 0 },
  { radius: 0, out: 0.7, tilt: 0 },
];
const ON_TRAY = 0.7;

const POT_RINGS: readonly Ring[] = [
  { radius: 3.2, out: 0, tilt: 100, open: 0.6 },
  { radius: 4, out: 4.6, tilt: 98 },
  { radius: 4.5, out: 4.7, tilt: 120 },
  { radius: 4.7, out: 6.8, tilt: 80 },
  { radius: 4.3, out: 7, tilt: 0 },
  { radius: 4, out: 6.6, tilt: -80, open: 0.6 },
  { radius: 3.7, out: 4, tilt: -80, open: 0.35 },
  { radius: 0, out: 3.8, tilt: 0, open: 0.4 },
];

/** A round tray on thin legs, with a pot on it. */
export function tableSurfaces({ table }: Seat): readonly Surface[] {
  const { height, leg, barAt } = TABLE;
  const top: Triple = [table.x, height, table.z];
  const stick = (from: Triple, to: Triple): Surface => {
    const way = plus(to, from, -1);
    const rings = evenly(0, Math.hypot(...way), 12).map((out): Ring => ({ radius: leg, out, tilt: 90 }));
    return { finish: "steel", geometry: turned(from, unit(way), rings, 10) };
  };
  const legs = tableLegs(table);
  return [
    { finish: "steel", geometry: turned(top, UP, TRAY_RINGS, 48) },
    ...legs.flat().map((foot) => stick(foot, plus(foot, UP, height))),
    ...legs.map(([from, to]) => stick(plus(from, UP, barAt), plus(to, UP, barAt))),
    { finish: "cover", geometry: turned(plus(top, [6, ON_TRAY, -4]), UP, POT_RINGS, 32) },
  ];
}

/** The largest blocks that fit in the tray. Its legs are too thin to keep light away. */
export function tableSolids({ table: { x, z } }: Seat): Piece {
  const { radius, height } = TABLE;
  return {
    parts: [0.38, Math.PI / 4, Math.PI / 2 - 0.38].map((angle) => {
      const [dx, dz] = [(radius - 1) * Math.cos(angle), (radius - 1) * Math.sin(angle)];
      return { min: [x - dx, height + 0.2, z - dz], max: [x + dx, height + ON_TRAY - 0.1, z + dz] };
    }),
  };
}

/** Two pairs of legs that stand across from each other. */
function tableLegs({ x, z }: Seat["table"]): readonly (readonly [Triple, Triple])[] {
  const legAt = (turns: number): Triple => {
    const angle = turns * 2 * Math.PI;
    return [x + TABLE.legsAt * Math.cos(angle), 0, z + TABLE.legsAt * Math.sin(angle)];
  };
  return [1 / 8, 3 / 8].map((turns) => [legAt(turns), legAt(turns + 1 / 2)]);
}
