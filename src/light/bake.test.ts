import { describe, expect, it } from "vitest";
import { bakeLight } from "./bake";
import type { Triple } from "./triple";

interface Point {
  readonly place: Triple;
  readonly normal: Triple;
  readonly open?: number;
}

const REFERENCE: Point = { place: [190, 189, 0], normal: [0, 0, 1] };
const FOLD: Point = { ...REFERENCE, open: 0.4 };
const NICHE: Point = { place: [-8, 120, 55], normal: [0, 0, 1] };
const WALL_BY_THE_NICHE: Point = { place: [0, 120, 40], normal: [1, 0, 0] };
const EDGES: readonly { edge: string; at: Point; away: Point }[] = [
  {
    edge: "the gallery wall",
    at: { place: [0, 150, 0], normal: [0, 0, 1] },
    away: { place: [1, 150, 0], normal: [0, 0, 1] },
  },
  {
    edge: "the floor",
    at: { place: [0, 0, 30], normal: [0, 1, 0] },
    away: { place: [1, 0, 30], normal: [0, 1, 0] },
  },
  {
    edge: "the ceiling",
    at: { place: [0, 270, 120], normal: [0, -1, 0] },
    away: { place: [1, 270, 120], normal: [0, -1, 0] },
  },
  {
    edge: "the wall around the window",
    at: { place: [0, 120, 55], normal: [1, 0, 0] },
    away: { place: [0, 120, 54], normal: [1, 0, 0] },
  },
];

const [COLUMNS, ROWS] = [15, 11];
const AROUND = 25;

/** A piece of the gallery wall with a point every five centimetres. */
function wallAround([x, y, z]: Triple): Point[] {
  return Array.from({ length: COLUMNS * ROWS }, (_, i) => ({
    place: [x + ((i % COLUMNS) - (COLUMNS - 1) / 2) * 5, y + (Math.floor(i / COLUMNS) - (ROWS - 1) / 2) * 5, z],
    normal: [0, 0, 1],
  }));
}

const WALL_AT_REFERENCE = wallAround(REFERENCE.place);
const LOWER_WALL = wallAround([190, 150, 0]);
const RUG = [60, 40, 20].map((radius) =>
  Array.from({ length: AROUND }, (_, column): Point => {
    const angle = (column / (AROUND - 1)) * 2 * Math.PI;
    return { place: [90 + radius * Math.cos(angle), 1, 120 + radius * Math.sin(angle)], normal: [0, 1, 0] };
  }),
);

describe("bakeLight", () => {
  const points = [
    ...WALL_AT_REFERENCE,
    ...LOWER_WALL,
    ...RUG.flat(),
    ...[REFERENCE, FOLD, NICHE, WALL_BY_THE_NICHE],
    ...EDGES.flatMap(({ at, away }) => [at, away]),
  ];
  const { light, sun } = bakeLight({
    room: {
      size: [380, 270, 320],
      window: { near: 55, far: 195, bottom: 20, top: 230, blind: 130 },
      sun: [-0.74, 0.4, 0.54],
      reflectance: {
        walls: [0.8, 0.7, 0.55],
        floor: [0.5, 0.4, 0.25],
        ceiling: [0.86, 0.85, 0.83],
        furniture: [0.6, 0.6, 0.6],
      },
      furniture: [],
    },
    places: new Float32Array(points.flatMap(({ place }) => place)),
    normals: new Float32Array(points.flatMap(({ normal }) => normal)),
    openness: new Float32Array(points.map(({ open = 1 }) => open)),
    sheets: [
      { first: 0, columns: COLUMNS, rows: ROWS },
      { first: WALL_AT_REFERENCE.length, columns: COLUMNS, rows: ROWS },
      { first: WALL_AT_REFERENCE.length + LOWER_WALL.length, columns: AROUND, rows: RUG.length, isRound: true },
    ],
    reference: REFERENCE,
  });
  const lightOn = (point: Point): Triple => {
    const first = points.indexOf(point) * 3;
    return [light[first] ?? NaN, light[first + 1] ?? NaN, light[first + 2] ?? NaN];
  };
  const redOn = (point: Point) => lightOn(point)[0];
  const greenOn = (point: Point) => lightOn(point)[1];

  it("shows a colour as it was chosen at the reference point", () => {
    const middle = WALL_AT_REFERENCE.find(({ place }) => place.join() === REFERENCE.place.join()) as Point;
    for (const value of lightOn(middle)) expect(value).toBeCloseTo(1, 1);
  });

  it("dims a point that lies in a fold", () => {
    expect(redOn(FOLD) / redOn(REFERENCE)).toBeCloseTo(0.4, 5);
  });

  it("makes the side of the window niche brighter than the wall next to it", () => {
    expect(redOn(NICHE)).toBeGreaterThan(redOn(WALL_BY_THE_NICHE));
  });

  it.each(EDGES)("lets no light from outside leak in along $edge", ({ at, away }) => {
    expect(redOn(at) / redOn(away)).toBeCloseTo(1, 1);
  });

  it("shows no steps in the light on a wall", () => {
    const steps = LOWER_WALL.flatMap((point, i) => {
      const before = LOWER_WALL[i - 1];
      return before && i % COLUMNS > 0 ? Math.abs(greenOn(point) / greenOn(before) - 1) : [];
    });
    expect(Math.max(...steps)).toBeLessThan(0.03);
  });

  it("closes the light on a round sheet, where its last column meets its first", () => {
    for (const row of RUG) expect(row.slice(-1).map(lightOn)).toEqual(row.slice(0, 1).map(lightOn));
  });

  it("warms the sun", () => {
    const [red, , blue] = sun;
    expect(red).toBeGreaterThan(blue);
  });
});
