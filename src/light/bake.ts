import { seededRandom } from "../layout/random";
import { simulateDaylight, type Daylight, type DaylitRoom } from "./daylight";
import { mapTriple, plus, times, type Triple } from "./triple";
import type { WindowOpening } from "./windowOpening";

export interface LightQuestion {
  readonly room: DaylitRoom;
  /** Three numbers per point. */
  readonly places: Float32Array;
  readonly normals: Float32Array;
  /** One number per point: 1 where light can reach it freely, less in a fold or a hollow. */
  readonly openness: Float32Array;
  /** Points that form sheets, row by row. Their light is smoothed. */
  readonly sheets: readonly Sheet[];
  /** The point whose light becomes exactly 1, so that colours there look the way they were chosen. */
  readonly reference: { readonly place: Triple; readonly normal: Triple };
}

export interface Sheet {
  readonly first: number;
  readonly columns: number;
  readonly rows: number;
  /** Set when the sheet goes all the way around, so that its last column lies on its first. */
  readonly isRound?: boolean;
}

export interface LightAnswer {
  /** Red, green, and blue per point. */
  readonly light: Float32Array;
  /** Light of the sun on a surface that faces it. */
  readonly sun: Triple;
  /** How bright the sky and the room look in a mirror. */
  readonly sky: Triple;
  readonly room: Triple;
}

const FULL_SKY = 3;
const ON_WALL = 0.01;
const SMOOTHING = 3;
const LOOKS = 24;
/** Eyes and cameras even out the colour of light, so only a part of its tint is left. */
const TINT = 0.5;
/** Colour of the sun next to the light indoors. */
const SUN_GLOW: Triple = [1.07, 1, 0.85];
/** Glossy things mirror a room that is a little darker than its middle. */
const INDOOR_SHEEN = 0.6;
/** Light in the niche of the window, as a part of the open sky. */
const NICHE = 0.34;
const NEIGHBOURS = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy, (2 - Math.abs(dx)) * (2 - Math.abs(dy))] as const));

export function bakeLight({ room, places, normals, openness, sheets, reference }: LightQuestion): LightAnswer {
  const daylight = simulateDaylight(room);
  const exposure = mapTriple(carefully(daylight, reference), (value) => 1 / value);
  const indoors = daylight.at([room.size[0] / 2, room.size[1] / 2, room.size[2] / 2], [0, 0, 1]);
  const outdoors = FULL_SKY * brightnessOf(exposure);
  const light = new Float32Array(places.length);
  const random = seededRandom(1);
  const isOnSheet = new Uint8Array(places.length / 3);
  for (const { first, columns, rows } of sheets) isOnSheet.fill(1, first, first + columns * rows);
  for (let point = 0; point < openness.length; point++) {
    const i = point * 3;
    const place: Triple = [places[i] ?? 0, places[i + 1] ?? 0, places[i + 2] ?? 0];
    const normal: Triple = [normals[i] ?? 0, normals[i + 1] ?? 0, normals[i + 2] ?? 0];
    const isInNiche = normal[0] < 0.99 && isBehindWall(room.window, place);
    const fromRoom = isInNiche ? indoors : daylight.at(place, normal, isOnSheet[point] ? random.next() : 0.5);
    const facingOut = isInNiche ? (1 - normal[0]) / 2 : 0;
    const fromOutside = outdoors * NICHE * facingOut * (0.8 + 0.2 * normal[1]);
    const open = openness[point] ?? 1;
    light.set(evened(times(fromRoom, exposure), (1 - facingOut) * open, fromOutside * open), i);
  }
  for (const sheet of sheets) for (let pass = 0; pass < SMOOTHING; pass++) smooth(light, sheet);
  const sun = brightnessOf(times(daylight.sun, exposure));
  return {
    light,
    sun: mapTriple(SUN_GLOW, (value) => value * sun),
    sky: [outdoors / Math.PI, outdoors / Math.PI, outdoors / Math.PI],
    room: mapTriple(times(indoors, exposure), (value) => (value / Math.PI) * INDOOR_SHEEN),
  };
}

/** The walls, the floor, and the ceiling also start in the plane of the window. Only its opening belongs to the niche. */
function isBehindWall({ near, far, bottom, top }: WindowOpening, [x, y, z]: Triple): boolean {
  return x < 0 || (x < ON_WALL && y >= bottom && y <= top && z >= near && z <= far);
}

/** Looks in many directions, because all other light is compared with this one point. */
function carefully({ at }: Daylight, { place, normal }: LightQuestion["reference"]): Triple {
  return Array.from({ length: LOOKS }, (_, i) => at(place, normal, (i + 0.5) / LOOKS)).reduce<Triple>(
    (sum, seen) => plus(sum, seen, 1 / LOOKS),
    [0, 0, 0],
  );
}

function evened(light: Triple, share: number, extra: number): Triple {
  const grey = brightnessOf(light);
  return mapTriple(light, (value) => (grey + (value - grey) * TINT) * share + extra);
}

function brightnessOf([red, green, blue]: Triple): number {
  return (red + green + blue) / 3;
}

/** Averages every point with its neighbours. */
function smooth(light: Float32Array, { first, columns, rows, isRound = false }: Sheet) {
  const before = light.slice(first * 3, (first + columns * rows) * 3);
  const around = columns - 1;
  const valueAt = (column: number, row: number, colour: number) => {
    const across = isRound ? (column + around) % around : Math.min(columns - 1, Math.max(0, column));
    const up = Math.min(rows - 1, Math.max(0, row));
    return before[(up * columns + across) * 3 + colour] ?? 0;
  };
  for (let i = 0; i < columns * rows; i++) {
    const [column, row] = [i % columns, Math.floor(i / columns)];
    for (let colour = 0; colour < 3; colour++) {
      let sum = 0;
      for (const [dx, dy, weight] of NEIGHBOURS) sum += valueAt(column + dx, row + dy, colour) * weight;
      light[(first + i) * 3 + colour] = sum / 16;
    }
  }
}
