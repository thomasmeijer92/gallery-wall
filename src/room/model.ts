import { Matrix4 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Room } from "../design/design";
import { groupBy } from "../groupBy";
import type { Sheet } from "../light/bake";
import type { Piece, Solid } from "../light/solids";
import { mapTriple, plus } from "../light/triple";
import type { WindowOpening } from "../light/windowOpening";
import { curtainSurface } from "./curtain";
import { books, knobs, ornaments, rug, sockets } from "./decor";
import { footprintsIn, type Footprint } from "./footprints";
import { cabinetParts, cabinetPlaces, cotParts } from "./furniture";
import { lampPlace, lampSurfaces } from "./lamp";
import { chairPiece, seatPlace, tableSolids, tableSurfaces } from "./seat";
import { evenly, softBox } from "./shapes";
import { shellSurfaces, skirting } from "./shell";
import type { Part, Surface } from "./surface";
import { openingOf, sillNose, windowParts } from "./window";

/** Everything in the room that stays put while you design. */
export interface RoomModel {
  readonly opening: WindowOpening;
  readonly surfaces: readonly Surface[];
  /** Which points form one sheet each, when all surfaces are put after each other. */
  readonly sheets: readonly Sheet[];
  /** Things that keep light from what is behind them. */
  readonly furniture: readonly Piece[];
  readonly footprints: readonly Footprint[];
}

const THIN = 0.3;
/** How deep the corner of a box lies under its rounding, as a part of the radius. */
const ROUNDED_OFF = 0.45;
const SLICES = 4;

export function modelRoom(room: Room): RoomModel {
  const { things, ...rest } = furnish(room);
  const inside = Object.values(things).flatMap(({ pieces = [], surfaces = [] }) => [
    ...pieces.flatMap(({ parts, turn }) => parts.map((part) => asSurface(part, turn))),
    ...surfaces,
  ]);
  return { ...rest, ...joinByFinish([...shellSurfaces(room, rest.opening), ...inside]) };
}

export interface Thing {
  readonly pieces?: readonly Piece<Part>[];
  readonly surfaces?: readonly Surface[];
}

interface Furnished extends Omit<RoomModel, "surfaces" | "sheets"> {
  readonly things: Readonly<Record<string, Thing>>;
}

export function furnish(room: Room): Furnished {
  const opening = openingOf(room.window);
  const places = cabinetPlaces(room);
  const seat = seatPlace(room);
  const lamp = lampPlace(room);
  const cot = [{ parts: cotParts(room) }];
  const cabinets = places.map((from) => ({ parts: cabinetParts(room.wallWidth, from) }));
  const chair = seat ? [chairPiece(seat)] : [];
  const curtain = curtainSurface(room, opening.near);
  const { plates, holes } = sockets(room);
  return {
    opening,
    things: {
      window: { pieces: [{ parts: windowParts(opening, sillNose(room, opening)) }] },
      skirting: { pieces: [{ parts: skirting(room, opening) }] },
      sockets: { pieces: [{ parts: plates }], surfaces: holes },
      curtain: { surfaces: curtain ? [curtain.surface] : [] },
      cot: { pieces: cot },
      cabinets: { pieces: cabinets, surfaces: places.flatMap((from) => knobs(room.wallWidth, from)) },
      books: { pieces: [{ parts: books(room.wallWidth, places) }] },
      ornaments: { surfaces: ornaments(room.wallWidth, places) },
      chair: { pieces: chair },
      table: { surfaces: seat ? tableSurfaces(seat) : [] },
      lamp: { surfaces: lamp ? lampSurfaces(lamp) : [] },
      rug: { surfaces: [rug(room)] },
    },
    footprints: footprintsIn(room, places, curtain?.hem ?? null),
    furniture: [
      ...[...cot, ...cabinets, ...chair].map(({ parts, ...rest }) => ({ ...rest, parts: parts.flatMap(coresOf) })),
      ...(curtain ? [{ parts: coresOf(curtain.solid) }] : []),
      ...(seat ? [tableSolids(seat)] : []),
    ],
  };
}

function asSurface({ finish, radius = 0, lean = 0, min, max }: Part, turn = 0): Surface {
  const geometry = softBox({ min, max }, { radius });
  if (lean !== 0) geometry.applyMatrix4(new Matrix4().makeShear(0, 0, 0, lean, 0, 0).setPosition(0, 0, -lean * min[1]));
  if (turn !== 0) geometry.rotateY(turn);
  return { finish, geometry };
}

/**
 * A part without its skin and its corners, so that light on its own surface does not start inside it.
 * A part that leans is cut in slices, with in each the straight block that fits.
 */
function coresOf({ min, max, radius = 0, lean = 0 }: Solid & Partial<Part>): readonly Solid[] {
  const deep = Math.max(THIN, radius * ROUNDED_OFF);
  const skin = mapTriple(min, (value, axis) => Math.min(deep, (max[axis] - value) / 4));
  const [low, high] = [plus(min, skin), plus(max, skin, -1)];
  if (lean === 0) return [{ min: low, max: high }];
  const heights = evenly(low[1], high[1], (high[1] - low[1]) / SLICES);
  return heights.slice(1).map((top, i) => {
    const bottom = heights[i] ?? top;
    const shifts = [bottom, top].map((y) => lean * (y - min[1]));
    return { min: [low[0], bottom, low[2] + Math.max(...shifts)], max: [high[0], top, high[2] + Math.min(...shifts)] };
  });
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
