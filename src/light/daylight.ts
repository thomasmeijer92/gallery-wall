import { faceOf, facesOf, patchesOf, radianceAt, type Face, type Reflectance } from "./faces";
import { groupSolids, isBlocked, type Solid } from "./solids";
import { basisAround, mapTriple, plus, times, type Triple } from "./triple";
import { opennessTowards, type WindowOpening } from "./windowOpening";

/** x runs along the gallery wall, y up, and z from the gallery wall into the room. All in centimetres. */
export interface DaylitRoom {
  readonly size: Triple;
  readonly window: WindowOpening;
  /** Points at the sun. */
  readonly sun: Triple;
  readonly reflectance: Reflectance & { readonly furniture: Triple };
  /** Furniture that stops light. Each group is one piece. */
  readonly furniture: readonly (readonly Solid[])[];
}

export interface Daylight {
  /**
   * Light that falls on a small surface from the sky and from the rest of the room. Direct sun is left out.
   * Another `turn` between 0 and 1 looks in slightly other directions.
   */
  readonly at: (point: Triple, normal: Triple, turn?: number) => Triple;
  /** Light on a surface that faces the sun. */
  readonly sun: Triple;
}

const SKY: Triple = [0.92, 0.97, 1.03];
const GARDEN: Triple = [0.74, 0.72, 0.6];
const SUN: Triple = [3.3, 2.95, 2.45];

const PATCH = 34;
const BOUNCES = 6;
const WINDOW_ROWS = 7;
const WINDOW_COLUMNS = 5;
const RINGS = 7;
const SPOKES = 9;
const LIFT = 0.05;
const FURNITURE_SHADE = 0.75;

const RAYS = raysAroundNormal();
const GOLDEN = 0.618034;

/** Works out how the light of one window spreads through a room, by letting it bounce between the walls. */
export function simulateDaylight(room: DaylitRoom): Daylight {
  const { size, window, sun, reflectance } = room;
  const groups = groupSolids(room.furniture);
  const faces = facesOf(size, reflectance, PATCH);
  const spots = windowSpots(window);
  let ambient: Triple = [0, 0, 0];

  function fromSky(point: Triple, normal: Triple, turn: number): Triple {
    let [red, green, blue] = [0, 0, 0];
    const [shiftY, shiftZ] = [(turn - 0.5) * spots.height, (((turn * 7 + GOLDEN) % 1) - 0.5) * spots.width];
    for (const [middleY, middleZ] of spots.places) {
      const [y, z] = [middleY + shiftY, middleZ + shiftZ];
      const [dx, dy, dz] = [-point[0], y - point[1], z - point[2]];
      const facing = dx * normal[0] + dy * normal[1] + dz * normal[2];
      if (facing <= 0) continue;
      const away = dx * dx + dy * dy + dz * dz;
      const open = opennessTowards(window, y, dy / -dx);
      const share = (open * facing * -dx * spots.area) / (away * (away + spots.nearby));
      if (share < 1e-5 || isBlocked(groups, point, [dx, dy, dz], 1)) continue;
      const height = Math.min(1, Math.max(0, 0.5 + (dy / Math.sqrt(away)) * 5));
      red += share * (GARDEN[0] + (SKY[0] - GARDEN[0]) * height);
      green += share * (GARDEN[1] + (SKY[1] - GARDEN[1]) * height);
      blue += share * (GARDEN[2] + (SKY[2] - GARDEN[2]) * height);
    }
    return [red, green, blue];
  }

  function fromRoom(point: Triple, normal: Triple, turn: number): Triple {
    const [side, up] = basisAround(normal);
    const [cos, sin] = [Math.cos(turn * 2 * Math.PI), Math.sin(turn * 2 * Math.PI)];
    let [red, green, blue] = [0, 0, 0];
    for (const [first, second, c] of RAYS) {
      const [a, b] = [first * cos - second * sin, first * sin + second * cos];
      const ray: Triple = [
        a * side[0] + b * up[0] + c * normal[0],
        a * side[1] + b * up[1] + c * normal[1],
        a * side[2] + b * up[2] + c * normal[2],
      ];
      const { face, far } = faceOf(faces, size, point, ray);
      const seen = isBlocked(groups, point, ray, far) ? ambient : radianceAt(face, point, ray, far, window);
      red += seen[0];
      green += seen[1];
      blue += seen[2];
    }
    const weight = Math.PI / RAYS.length;
    return [red * weight, green * weight, blue * weight];
  }

  function fromSun(point: Triple, normal: Triple): number {
    const facing = sun[0] * normal[0] + sun[1] * normal[1] + sun[2] * normal[2];
    const far = -point[0] / sun[0];
    if (facing <= 0 || far <= 0) return 0;
    const y = point[1] + sun[1] * far;
    const z = point[2] + sun[2] * far;
    const isInside = y > window.bottom && y < window.top && z > window.near && z < window.far;
    if (!isInside || isBlocked(groups, point, sun, far)) return 0;
    return facing * opennessTowards(window, y, sun[1] / -sun[0]);
  }

  const patches = patchesOf(faces).map((patch) => {
    const lifted = lift(patch.middle, patch.face.normal);
    const sunlit = patch.probes.reduce((sum, probe) => sum + fromSun(lift(probe, patch.face.normal), patch.face.normal), 0);
    const sky = fromSky(lifted, patch.face.normal, 0.5);
    const share = sunlit / patch.probes.length;
    return { ...patch, lifted, first: plus(sky, SUN, share) };
  });
  for (let bounce = 0; bounce <= BOUNCES; bounce++) {
    const light = patches.map(({ first, lifted, face }) => (bounce === 0 ? first : plus(first, fromRoom(lifted, face.normal, 0))));
    for (const [i, { face, index }] of patches.entries()) {
      const here = light[i] ?? [0, 0, 0];
      for (const colour of [0, 1, 2] as const) {
        face.radiance[index * 3 + colour] = (here[colour] * face.reflectance[colour]) / Math.PI;
      }
    }
    ambient = mapTriple(times(meanRadiance(faces), reflectance.furniture), (value) => value * FURNITURE_SHADE);
  }

  return {
    at: (point, normal, turn = 0.5) => {
      const lifted = lift(point, normal);
      return plus(fromSky(lifted, normal, turn), fromRoom(lifted, normal, turn));
    },
    sun: SUN,
  };
}

/**
 * Divides the window in spots that each count as one point. `nearby` is added to the square of the distance, so that a
 * spot does not blind a point that nearly touches it.
 */
function windowSpots({ near, far, bottom, top }: WindowOpening) {
  const [width, height] = [(far - near) / WINDOW_COLUMNS, (top - bottom) / WINDOW_ROWS];
  const places = Array.from({ length: WINDOW_ROWS * WINDOW_COLUMNS }, (_, i) => {
    const row = Math.floor(i / WINDOW_COLUMNS);
    const column = i % WINDOW_COLUMNS;
    return [bottom + (row + 0.5) * height, near + (column + 0.5) * width] as const;
  });
  const area = width * height;
  return { places, width, height, area, nearby: area / Math.PI };
}

/** Directions around (0, 0, 1). Each one stands for an equal share of the light that a surface receives. */
function raysAroundNormal(): readonly Triple[] {
  return Array.from({ length: RINGS * SPOKES }, (_, i) => {
    const ring = Math.floor(i / SPOKES);
    const out = Math.sqrt((ring + 0.5) / RINGS);
    const turn = (2 * Math.PI * ((i % SPOKES) + ring * 0.38)) / SPOKES;
    return [out * Math.cos(turn), out * Math.sin(turn), Math.sqrt(1 - out * out)];
  });
}

function lift(point: Triple, normal: Triple): Triple {
  return plus(point, normal, LIFT);
}

function meanRadiance(faces: readonly Face[]): Triple {
  const sum = [0, 0, 0];
  let count = 0;
  for (const { radiance } of faces) {
    count += radiance.length / 3;
    radiance.forEach((value, i) => (sum[i % 3] = (sum[i % 3] ?? 0) + value));
  }
  return [(sum[0] ?? 0) / count, (sum[1] ?? 0) / count, (sum[2] ?? 0) / count];
}
