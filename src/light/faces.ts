import type { Axis, Triple } from "./triple";
import type { WindowOpening } from "./windowOpening";

/** How much of each colour the inside of the room sends back, from 0 to 1. */
export interface Reflectance {
  readonly walls: Triple;
  readonly floor: Triple;
  readonly ceiling: Triple;
}

/** One inside surface of the room, divided in patches that each give off their own light. */
export interface Face {
  readonly axis: Axis;
  readonly at: number;
  readonly normal: Triple;
  readonly across: Axis;
  readonly up: Axis;
  readonly width: number;
  readonly height: number;
  readonly columns: number;
  readonly rows: number;
  readonly reflectance: Triple;
  /** Red, green, and blue per patch, row by row. */
  readonly radiance: Float64Array;
}

interface Patch {
  readonly face: Face;
  readonly index: number;
  readonly middle: Triple;
  /** Places spread over the patch. */
  readonly probes: readonly Triple[];
}

const DARK: Triple = [0, 0, 0];
const PROBES = 4;
const PLANES: readonly (readonly [Axis, Axis])[] = [
  [2, 1],
  [0, 2],
  [0, 1],
];

/** Two faces per axis: first the one at 0, then the one across the room. */
export function facesOf(size: Triple, { walls, floor, ceiling }: Reflectance, patch: number): readonly Face[] {
  return ([0, 1, 2] as const).flatMap((axis) =>
    [0, size[axis]].map((at) => {
      const [across, up] = PLANES[axis] ?? [0, 1];
      const [width, height] = [size[across], size[up]];
      const columns = Math.max(2, Math.round(width / patch));
      const rows = Math.max(2, Math.round(height / patch));
      const facing = at === 0 ? 1 : -1;
      return {
        axis,
        at,
        normal: [axis === 0 ? facing : 0, axis === 1 ? facing : 0, axis === 2 ? facing : 0],
        across,
        up,
        width,
        height,
        columns,
        rows,
        reflectance: axis !== 1 ? walls : at === 0 ? floor : ceiling,
        radiance: new Float64Array(columns * rows * 3),
      } satisfies Face;
    }),
  );
}

export function patchesOf(faces: readonly Face[]): readonly Patch[] {
  return faces.flatMap((face) => {
    const { columns, rows, width, height } = face;
    return Array.from({ length: columns * rows }, (_, index) => {
      const [column, row] = [index % columns, Math.floor(index / columns)];
      const place = (a: number, b: number) => onFace(face, ((column + a) / columns) * width, ((row + b) / rows) * height);
      const probes = Array.from({ length: PROBES * PROBES }, (_, i) =>
        place(((i % PROBES) + 0.5) / PROBES, (Math.floor(i / PROBES) + 0.5) / PROBES),
      );
      return { face, index, middle: place(0.5, 0.5), probes };
    });
  });
}

/** The face that a ray from inside the room ends on, and how many times its own length it goes. */
export function faceOf(faces: readonly Face[], size: Triple, from: Triple, ray: Triple) {
  let far = Number.POSITIVE_INFINITY;
  let hit = 0;
  for (const axis of [0, 1, 2] as const) {
    const step = ray[axis];
    if (step === 0) continue;
    const distance = ((step > 0 ? size[axis] : 0) - from[axis]) / step;
    if (distance < far) {
      far = distance;
      hit = axis * 2 + (step > 0 ? 1 : 0);
    }
  }
  const face = faces[hit];
  if (!face) throw new Error("A room has six faces");
  return { face, far };
}

/** The light that a face gives off where the ray ends, smoothed between patches. */
export function radianceAt(face: Face, from: Triple, ray: Triple, far: number, window: WindowOpening): Triple {
  const { across, up, columns, rows, width, height, radiance } = face;
  const u = from[across] + ray[across] * far;
  const v = from[up] + ray[up] * far;
  if (face.axis === 0 && face.at === 0 && u > window.near && u < window.far && v > window.bottom && v < window.top) return DARK;
  const column = Math.min(columns - 1.001, Math.max(0, (u / width) * columns - 0.5));
  const row = Math.min(rows - 1.001, Math.max(0, (v / height) * rows - 0.5));
  const [left, below] = [Math.floor(column), Math.floor(row)];
  const [toRight, toTop] = [column - left, row - below];
  const first = (below * columns + left) * 3;
  const above = first + columns * 3;
  const blend = (colour: number) =>
    ((radiance[first + colour] ?? 0) * (1 - toRight) + (radiance[first + 3 + colour] ?? 0) * toRight) * (1 - toTop) +
    ((radiance[above + colour] ?? 0) * (1 - toRight) + (radiance[above + 3 + colour] ?? 0) * toRight) * toTop;
  return [blend(0), blend(1), blend(2)];
}

function onFace({ axis, across, at }: Face, u: number, v: number): Triple {
  const place = [0, 0, 0];
  place[axis] = at;
  place[across] = u;
  place[3 - axis - across] = v;
  return [place[0] ?? 0, place[1] ?? 0, place[2] ?? 0];
}
