import type { Room } from "../design/design";
import { plus, type Triple } from "../light/triple";
import { tileOf } from "./paint";
import { composePhoto } from "./photo";
import { evenly, turned, type Ring } from "./shapes";
import type { Surface } from "./surface";

const DOWN: Triple = [0, -1, 0];

const SHADE = { radius: 20, height: 22 };
/** With less cord than this, the shade seems to float under the ceiling. */
const CORD = { radius: 0.4, least: 6, most: 60 };
/** Closer to the camera, a lamp would fill the top of the photo. This is a share of the way from the wall to the camera. */
const CLOSEST = 0.33;
/** A smaller lamp than this share of a full one looks like a toy. */
const LEAST_SIZE = 0.6;
/** Centimetres of wicker around the shade, however wide it is, so that the weave closes. */
const GIRTH = 4 * tileOf("wicker")[0];

export interface Lamp {
  readonly ceiling: Triple;
  readonly cord: number;
  /** 1 for a full lamp. */
  readonly size: number;
}

/** The lamp hangs in the middle of a room that is not too deep, high enough to leave the whole gallery wall in view. */
export function lampPlace(room: Room): Lamp | null {
  const [x, height, far] = composePhoto(room, 1).eye;
  const z = Math.min(room.depth / 2, far * CLOSEST);
  const space = ((room.ceiling - height) * (z - SHADE.radius)) / far;
  const size = Math.min(1, (space - CORD.least) / SHADE.height);
  if (size < LEAST_SIZE) return null;
  return { ceiling: [x, room.ceiling, z], cord: Math.min(CORD.most, space - SHADE.height * size), size };
}

/** A shade of wicker, open at the bottom, with a bulb in it. */
export function lampSurfaces({ ceiling, cord, size }: Lamp): readonly Surface[] {
  const top = plus(ceiling, DOWN, cord);
  /** Shrinks the shape and leaves its texture alone, so that a small shade also shows its rim. */
  const hung = (rings: readonly Ring[], segments: number, girth?: number) =>
    turned([0, 0, 0], DOWN, rings, segments, girth).scale(size, size, size).translate(...top);
  return [
    { finish: "wicker", geometry: hung(SHADE_RINGS, 40, GIRTH) },
    { finish: "socket", geometry: hung(BULB_RINGS, 16) },
    { finish: "socket", geometry: turned(ceiling, DOWN, CANOPY_RINGS, 24) },
    { finish: "steel", geometry: turned(ceiling, DOWN, [0, cord + 8 * size].map(aroundCord), 8) },
  ];
}

const { radius, height } = SHADE;
const RIM = 0.5;
const outside = evenly(0, height - RIM, 5.5);
const wide = (out: number) => radius - 3.5 * (1 - out / height) ** 2;

const SHADE_RINGS: readonly Ring[] = [
  { radius: 6, out: 0.4, tilt: 180 },
  ...outside.map((out): Ring => ({ radius: wide(out), out, tilt: 90 })),
  { radius: radius - RIM, out: height, tilt: 0 },
  ...outside.toReversed().map((out): Ring => ({ radius: wide(out) - 1, out, tilt: -90, open: 0.35 + 0.4 * (out / height) })),
];

const BULB = { radius: 4.2, at: 14.8 };
const BULB_RINGS: readonly Ring[] = [
  { radius: 1.5, out: 8, tilt: 90, open: 0.5 },
  { radius: 1.5, out: 10.6, tilt: 100, open: 0.5 },
  ...[145, 115, 90, 65, 40, 20, 0].map((tilt): Ring => {
    const angle = (tilt / 180) * Math.PI;
    return { radius: BULB.radius * Math.sin(angle), out: BULB.at + BULB.radius * Math.cos(angle), tilt, open: 0.65 };
  }),
];

const CANOPY_RINGS: readonly Ring[] = [
  { radius: 5, out: 0, tilt: 90 },
  { radius: 5, out: 1.4, tilt: 70 },
  { radius: 4.4, out: 2, tilt: 10 },
  { radius: 0, out: 2, tilt: 0 },
];

const aroundCord = (out: number): Ring => ({ radius: CORD.radius, out, tilt: 90 });
