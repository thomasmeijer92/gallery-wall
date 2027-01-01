import { BufferAttribute, BufferGeometry } from "three";
import type { Solid } from "../light/solids";
import { basisAround, mapTriple, plus, unit, type Axis, type Triple } from "../light/triple";

interface Softness {
  /** How far the edges are rounded off. */
  readonly radius?: number;
  /** Largest distance between two points, so that the light can change along a surface. */
  readonly step?: number;
}

const HALFWAY_ROUND = 0.55;
/** An edge that is rounded off by less than this is a pixel or two wide. One slanted strip is enough for it. */
const SMALL = 1;

/** A box with rounded edges. Its texture runs along the longest side and is measured in centimetres. */
export function softBox({ min, max }: Solid, { radius = 0, step = 16 }: Softness = {}): BufferGeometry {
  const half = mapTriple(min, (value, axis) => (max[axis] - value) / 2);
  const middle = plus(min, half);
  const round = Math.min(radius, ...half);
  const longest = ([0, 1, 2] as const).reduce<Axis>((best, axis) => (half[axis] > half[best] ? axis : best), 0);
  const shift = Math.abs(Math.sin(middle[0] * 12.9 + middle[1] * 78.2 + middle[2] * 37.7)) * 400;
  const mesh = new MeshBuilder();

  for (const axis of [0, 1, 2] as const) {
    for (const facing of [-1, 1] as const) {
      const [a, b] = facing === 1 ? [next(axis), next(next(axis))] : [next(next(axis)), next(axis)];
      const along = a === longest ? a : b;
      const beside = along === a ? b : a;
      const flat: Triple = [axis === 0 ? facing : 0, axis === 1 ? facing : 0, axis === 2 ? facing : 0];
      mesh.grid(linesAcross(half[a], round, step), linesAcross(half[b], round, step), (u, v) => {
        const spot = mapTriple(half, (value, i) => (i === axis ? facing * value : i === a ? u : v));
        const core = mapTriple(spot, (value, i) => clamp(value, half[i] - round));
        const normal = round > 0 ? unit(plus(spot, core, -1)) : flat;
        return {
          place: plus(middle, plus(core, normal, round > 0 ? round : 0)),
          normal,
          uv: [spot[along] + shift, spot[beside] + shift + axis * 7],
        };
      });
    }
  }
  return mesh.build();
}

/**
 * A flat sheet that starts in a corner, with a point where each line of `us` crosses a line of `vs`.
 * It faces the way that `across` times `up` points. Its texture is measured in centimetres.
 */
export function panel(corner: Triple, across: Triple, up: Triple, us: readonly number[], vs: readonly number[]) {
  const mesh = new MeshBuilder();
  const normal: Triple = [
    across[1] * up[2] - across[2] * up[1],
    across[2] * up[0] - across[0] * up[2],
    across[0] * up[1] - across[1] * up[0],
  ];
  mesh.grid(us, vs, (u, v) => {
    const place = plus(plus(corner, across, u), up, v);
    const measure = (direction: Triple) =>
      place[0] * Math.abs(direction[0]) + place[1] * Math.abs(direction[1]) + place[2] * Math.abs(direction[2]);
    return { place, normal, uv: [measure(across), measure(up)] };
  });
  return { geometry: mesh.build(), grid: { columns: us.length, rows: vs.length } };
}

/** One circle of a turned shape. */
export interface Ring {
  readonly radius: number;
  /** Distance along the axis. */
  readonly out: number;
  /** Which way the surface faces, in degrees: 0 is along the axis, 90 away from it, and 180 backwards. */
  readonly tilt: number;
  readonly open?: number;
}

/**
 * A round shape around an axis, like something made on a lathe. The rings run from its outer edge to its tip.
 * Its texture lies flat across the axis, or goes once around the shape when it gets the centimetres for that.
 */
export function turned(foot: Triple, axis: Triple, rings: readonly Ring[], segments = 24, girth?: number): BufferGeometry {
  const [side, up] = basisAround(axis);
  const mesh = new MeshBuilder();
  mesh.grid(evenly(0, 2 * Math.PI, (2 * Math.PI) / segments), [...rings.keys()], (angle, index) => {
    const { radius, out, tilt, open = 1 } = rings[index] ?? { radius: 0, out: 0, tilt: 0 };
    const round = plus(plus([0, 0, 0], side, Math.cos(angle)), up, Math.sin(angle));
    const lean = (tilt / 180) * Math.PI;
    return {
      place: plus(plus(foot, axis, out), round, radius),
      normal: plus(plus([0, 0, 0], axis, Math.cos(lean)), round, Math.sin(lean)),
      uv:
        girth === undefined
          ? [Math.cos(angle) * radius + out, Math.sin(angle) * radius + out]
          : [(angle / (2 * Math.PI)) * girth, out],
      open,
    };
  });
  return mesh.build();
}

interface Vertex {
  readonly place: Triple;
  readonly normal: Triple;
  readonly uv: readonly [number, number];
  /** 1 where light can reach the point freely, less in a fold or a hollow. */
  readonly open?: number;
}

export class MeshBuilder {
  readonly #place: number[] = [];
  readonly #normal: number[] = [];
  readonly #uv: number[] = [];
  readonly #openness: number[] = [];
  readonly #index: number[] = [];

  /** Adds a sheet of points. It faces the way that a step in `us` times a step in `vs` points. */
  grid(us: readonly number[], vs: readonly number[], vertexAt: (u: number, v: number) => Vertex) {
    const first = this.#openness.length;
    for (const v of vs) {
      for (const u of us) {
        const { place, normal, uv, open = 1 } = vertexAt(u, v);
        this.#place.push(...place);
        this.#normal.push(...normal);
        this.#uv.push(...uv);
        this.#openness.push(open);
      }
    }
    const columns = us.length;
    for (let row = 0; row < vs.length - 1; row++) {
      for (let column = 0; column < columns - 1; column++) {
        const corner = first + row * columns + column;
        this.#index.push(corner, corner + 1, corner + columns + 1, corner, corner + columns + 1, corner + columns);
      }
    }
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.#place), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(this.#normal), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(this.#uv), 2));
    geometry.setAttribute("openness", new BufferAttribute(new Float32Array(this.#openness), 1));
    geometry.setIndex(this.#index);
    return geometry;
  }
}

export function evenly(from: number, to: number, step: number): readonly number[] {
  const count = Math.max(1, Math.ceil((to - from) / step - 1e-6));
  return Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
}

function linesAcross(half: number, round: number, step: number): readonly number[] {
  if (round === 0) return evenly(-half, half, step);
  const flat = half - round;
  const straight = evenly(-flat, flat, step);
  if (round < SMALL) return [-half, ...straight, half];
  const bend = flat + round * HALFWAY_ROUND;
  return [-half, -bend, ...straight, bend, half];
}

function next(axis: Axis): Axis {
  return ((axis + 1) % 3) as Axis;
}

function clamp(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}
