import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Room } from "../design/design";
import type { Sheet } from "../light/bake";
import type { Solid } from "../light/solids";
import { mapTriple, plus } from "../light/triple";
import type { WindowOpening } from "../light/windowOpening";
import { curtainSurface } from "./curtain";
import { softBox } from "./shapes";
import { shellSurfaces, skirting } from "./shell";
import type { Part, Surface } from "./surface";
import { openingOf, windowParts } from "./window";

/** Everything in the room that stays put while you design. */
export interface RoomModel {
  readonly opening: WindowOpening;
  readonly surfaces: readonly Surface[];
  /** Which points form flat sheets, when all surfaces are put after each other. */
  readonly sheets: readonly Sheet[];
  /** Things that keep light from what is behind them. Each group is one piece. */
  readonly furniture: readonly (readonly Solid[])[];
}

const THIN = 0.3;

export function modelRoom(room: Room): RoomModel {
  const opening = openingOf(room.window);
  const curtain = curtainSurface(room, opening.near);
  const surfaces = [
    ...shellSurfaces(room, opening),
    ...(curtain ? [curtain.surface] : []),
    ...[...windowParts(opening), ...skirting(room)].map(asSurface),
  ];
  return {
    opening,
    ...joinByFinish(surfaces),
    furniture: curtain ? [[coreOf(curtain.solid)]] : [],
  };
}

function asSurface({ finish, radius = 0, min, max }: Part): Surface {
  return { finish, geometry: softBox({ min, max }, { radius }) };
}

/** A solid without its skin, so that light on its own surface does not start inside it. */
function coreOf({ min, max }: Solid): Solid {
  const skin = mapTriple(min, (value, axis) => Math.min(THIN, (max[axis] - value) / 4));
  return { min: plus(min, skin), max: plus(max, skin, -1) };
}

function joinByFinish(surfaces: readonly Surface[]): Pick<RoomModel, "surfaces" | "sheets"> {
  const byFinish = [...Map.groupBy(surfaces, ({ finish }) => finish)];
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
