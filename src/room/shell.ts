import type { Room } from "../design/design";
import type { Triple } from "../light/triple";
import type { WindowOpening } from "../light/windowOpening";
import { composePhoto } from "./photo";
import { evenly, panel } from "./shapes";
import type { Part, Surface } from "./surface";
import { REVEAL } from "./window";

const FINE = 5;
const COARSE = 9;
/** The camera steps back for a wider wall, so from here on the points can lie further apart in the same picture. */
const WIDE = 400;
/** Past the wall across the room the light stays the same, so there a few points will do. */
const SPARSE = 60;
/** The wall ends inside the sill. Level with its top, the edge of the wall would show through. */
const UNDER_SILL = 1;
const SKIRTING = { height: 7, depth: 1.3 };

/**
 * The walls, the floor, the ceiling, and the niche of the window. The sides go on past the wall across the room,
 * because the camera stands there and a wide picture shows more of them.
 */
export function shellSurfaces(room: Room, { near, far, bottom, top }: WindowOpening): readonly Surface[] {
  const { wallWidth, ceiling, depth } = room;
  const pastCamera = composePhoto(room, 1).eye[2];
  const spread = Math.max(1, wallWidth / WIDE);
  const [fine, coarse] = [FINE * spread, COARSE * spread];
  const [x, y, z]: readonly [Triple, Triple, Triple] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  const besideWindow = (low: number, high: number, places: readonly number[]): Surface => ({
    finish: "wall",
    ...panel([0, 0, 0], y, z, evenly(low, high, coarse), places),
  });
  const onwards = (from: number, step: number) => [
    ...evenly(from, depth, step),
    ...evenly(depth, pastCamera, SPARSE).slice(1),
  ];
  const nicheDepth = evenly(0, REVEAL + 2, coarse);
  const nicheHeight = evenly(0, top - bottom, coarse);
  const back = -REVEAL - 2;
  return [
    { finish: "wall", ...panel([0, 0, 0], x, y, evenly(0, wallWidth, fine), evenly(0, ceiling, fine)) },
    { finish: "wall", ...panel([wallWidth, 0, 0], z, y, onwards(0, coarse), evenly(0, ceiling, coarse)) },
    besideWindow(0, ceiling, evenly(0, near, coarse)),
    besideWindow(0, Math.max(0, bottom - UNDER_SILL), evenly(near, far, coarse)),
    besideWindow(top, ceiling, evenly(near, far, coarse)),
    besideWindow(0, ceiling, onwards(far, coarse)),
    { finish: "floor", ...panel([0, 0, 0], x, [0, 0, -1], evenly(0, wallWidth, fine), mirrored(onwards(0, fine))) },
    { finish: "ceiling", ...panel([0, ceiling, 0], x, z, evenly(0, wallWidth, coarse), onwards(0, coarse)) },
    { finish: "paint", ...panel([back, bottom, near], x, y, nicheDepth, nicheHeight) },
    { finish: "paint", ...panel([back, bottom, far], y, x, nicheHeight, nicheDepth) },
    { finish: "paint", ...panel([back, top, near], x, z, nicheDepth, evenly(0, far - near, coarse)) },
  ];
}

function mirrored(places: readonly number[]): readonly number[] {
  return places.map((place) => -place).reverse();
}

/** The boards along the floor. A window that comes down to the floor leaves a gap between them. */
export function skirting({ wallWidth, depth }: Room, { near, far, bottom }: WindowOpening): readonly Part[] {
  const { height, depth: thick } = SKIRTING;
  const board = (min: Part["min"], max: Part["max"]): Part => ({ min, max, finish: "paint", radius: 0.3 });
  const besideWindow = bottom < height ? ([[0, near], [far, depth]] as const) : ([[0, depth]] as const);
  return [
    board([0, 0, 0], [wallWidth, height, thick]),
    ...besideWindow.filter(([from, to]) => to > from).map(([from, to]) => board([0, 0, from], [thick, height, to])),
    board([wallWidth - thick, 0, 0], [wallWidth, height, depth]),
  ];
}
