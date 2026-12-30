import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Room } from "../design/design";
import { groupBy } from "../groupBy";
import type { Sheet } from "../light/bake";
import type { Solid } from "../light/solids";
import { mapTriple, plus } from "../light/triple";
import type { WindowOpening } from "../light/windowOpening";
import { curtainSurface } from "./curtain";
import { books, knobs, ornaments, rug, sockets } from "./decor";
import { footprintsIn, type Footprint } from "./footprints";
import { cabinetParts, cabinetPlaces, cotParts } from "./furniture";
import { softBox } from "./shapes";
import { shellSurfaces, skirting } from "./shell";
import type { Part, Surface } from "./surface";
import { openingOf, windowParts } from "./window";

/** Everything in the room that stays put while you design. */
export interface RoomModel {
  readonly opening: WindowOpening;
  readonly surfaces: readonly Surface[];
  /** Which points form one sheet each, when all surfaces are put after each other. */
  readonly sheets: readonly Sheet[];
  /** Things that keep light from what is behind them. Each group is one piece. */
  readonly furniture: readonly (readonly Solid[])[];
  readonly footprints: readonly Footprint[];
}

const THIN = 0.3;
/** How deep the corner of a box lies under its rounding, as a part of the radius. */
const ROUNDED_OFF = 0.45;

export function modelRoom(room: Room): RoomModel {
  const opening = openingOf(room.window);
  const cot = cotParts(room);
  const places = cabinetPlaces(room);
  const cabinets = places.map((from) => cabinetParts(room.wallWidth, from));
  const curtain = curtainSurface(room, opening.near);
  const { plates, holes } = sockets(room);
  const parts = [
    ...cot,
    ...cabinets.flat(),
    ...books(room.wallWidth, places),
    ...windowParts(opening),
    ...skirting(room, opening),
    ...plates,
  ];
  const surfaces = [
    ...shellSurfaces(room, opening),
    ...(curtain ? [curtain.surface] : []),
    ...parts.map(asSurface),
    ...holes,
    ...places.flatMap((from) => knobs(room.wallWidth, from)),
    ...ornaments(room.wallWidth, places),
    rug(room),
  ];
  return {
    opening,
    ...joinByFinish(surfaces),
    footprints: footprintsIn(room, places, curtain?.hem ?? null),
    furniture: [cot, ...cabinets, ...(curtain ? [[curtain.solid]] : [])].map((piece) => piece.map(coreOf)),
  };
}

function asSurface({ finish, radius = 0, min, max }: Part): Surface {
  return { finish, geometry: softBox({ min, max }, { radius }) };
}

/** A solid without its skin and its corners, so that light on its own surface does not start inside it. */
function coreOf({ min, max, radius = 0 }: Solid & Pick<Part, "radius">): Solid {
  const deep = Math.max(THIN, radius * ROUNDED_OFF);
  const skin = mapTriple(min, (value, axis) => Math.min(deep, (max[axis] - value) / 4));
  return { min: plus(min, skin), max: plus(max, skin, -1) };
}

function joinByFinish(surfaces: readonly Surface[]): Pick<RoomModel, "surfaces" | "sheets"> {
  const byFinish = [...groupBy(surfaces, ({ finish }) => finish)];
  const sheets: Sheet[] = [];
  let first = 0;
  for (const { geometry, grid } of byFinish.flatMap(([, same]) => same)) {
    if (grid) sheets.push({ first, ...grid });
    first += geometry.getAttribute("position").count;
  }
  return {
    sheets,
    surfaces: byFinish.map(([finish, same]) => ({ finish, geometry: mergeGeometries(same.map(({ geometry }) => geometry)) })),
  };
}
