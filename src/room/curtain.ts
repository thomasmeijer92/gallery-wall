import type { Room } from "../design/design";
import type { Solid } from "../light/solids";
import { plus, unit, type Triple } from "../light/triple";
import { evenly, MeshBuilder } from "./shapes";
import { cotPlace } from "./furniture";
import type { Surface } from "./surface";

const CURTAIN = { narrowest: 15, widest: 62, fold: 12.5, swing: 4.6, away: 8.5, floor: 1.2, rail: 1 };
/** From the wall to the deepest fold. */
export const CURTAIN_REACH = 14.5;
/** Folds that are pressed flatter than this no longer look like a curtain. */
const FLATTEST = 0.5;

/** Where the curtain ends above the floor: along the wall from and to, how far from the wall, and how far it swings. */
export interface Hem {
  readonly from: number;
  readonly to: number;
  readonly away: number;
  readonly swing: number;
}

/** A pleated curtain in the corner between the gallery wall and the window. A cot that stands close to it presses it flat. */
export function curtainSurface(room: Room, near: number): { surface: Surface; solid: Solid; hem: Hem } | null {
  const to = near - 3;
  const from = Math.max(3, to - CURTAIN.widest);
  const width = to - from;
  const cot = cotPlace(room);
  const pressed = from < cot.front ? Math.min(1, cot.left / CURTAIN_REACH) : 1;
  if (width < CURTAIN.narrowest || pressed < FLATTEST) return null;
  const { floor, rail } = CURTAIN;
  const [swing, away] = [CURTAIN.swing * pressed, CURTAIN.away * pressed];
  const folds = Math.max(2, Math.round(width / CURTAIN.fold));
  const [low, high] = [floor, room.ceiling - rail];

  function placeAt(across: number, up: number): Triple {
    const share = (up - low) / (high - low);
    const loose = 1 - share;
    const turn = across * folds * 2 * Math.PI + Math.sin(across * 9 + share * 2.6) * 0.45 * loose;
    const deep = swing * (0.72 + 0.28 * Math.sin(across * 17 + 1.3)) * (0.8 + 0.35 * loose);
    const bend = Math.sin(turn) + 0.18 * Math.sin(2 * turn + 0.8);
    return [away + deep * bend, up, from + across * width + Math.cos(turn) * deep * 0.42];
  }

  const mesh = new MeshBuilder();
  const [us, vs] = [evenly(0, 1, 1 / (folds * 18)), evenly(low, high, 12)];
  mesh.grid(us.toReversed(), vs, (across, up) => {
    const place = placeAt(across, up);
    const [ax, ay, az] = plus(placeAt(across + 0.002, up), place, -1);
    const [bx, by, bz] = plus(placeAt(across, up + 1), place, -1);
    const normal = unit([by * az - bz * ay, bz * ax - bx * az, bx * ay - by * ax]);
    const ridge = Math.min(1, Math.max(0, (place[0] - away) / (2 * swing) + 0.5));
    const isLastFold = across > 1 - 0.7 / folds;
    const shaded = isLastFold ? 1 : 1 - 0.55 * Math.max(0, normal[2]);
    return { place, normal, uv: [across * width * 1.9, up], open: (0.62 + 0.68 * ridge) * shaded };
  });
  return {
    surface: { finish: "curtain", geometry: mesh.build(), grid: { columns: us.length, rows: vs.length } },
    solid: { min: [0.5, low, from + 1], max: [away - swing * 1.3, high, to - 1] },
    hem: { from, to, away, swing },
  };
}
