import { describe, expect, it } from "vitest";
import { bakeLight, type LightQuestion } from "./bake";
import type { Triple } from "./triple";

const REFERENCE = { place: [190, 189, 0], normal: [0, 0, 1] } as const;

function questionAbout(points: readonly { place: Triple; normal: Triple; open?: number }[]): LightQuestion {
  return {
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
    sheets: [],
    reference: REFERENCE,
  };
}

const [COLUMNS, ROWS] = [15, 11];
const MIDDLE = Math.floor((COLUMNS * ROWS) / 2);

/** A piece of the gallery wall with a point every five centimetres. */
function sheetAround([x, y, z]: Triple): LightQuestion {
  const points = Array.from({ length: COLUMNS * ROWS }, (_, i) => ({
    place: [x + ((i % COLUMNS) - (COLUMNS - 1) / 2) * 5, y + (Math.floor(i / COLUMNS) - (ROWS - 1) / 2) * 5, z],
    normal: [0, 0, 1],
  })) satisfies { place: Triple; normal: Triple }[];
  return { ...questionAbout(points), sheets: [{ first: 0, columns: COLUMNS, rows: ROWS }] };
}

describe("bakeLight", () => {
  it("shows a colour as it was chosen at the reference point", () => {
    const { light } = bakeLight(sheetAround(REFERENCE.place));
    const middle = light.slice(MIDDLE * 3, MIDDLE * 3 + 3);
    for (const value of middle) expect(value).toBeCloseTo(1, 1);
  });

  it("dims a point that lies in a fold", () => {
    const { light } = bakeLight(questionAbout([REFERENCE, { ...REFERENCE, open: 0.4 }]));
    expect((light[3] ?? 0) / (light[0] ?? 1)).toBeCloseTo(0.4, 5);
  });

  it("makes the side of the window niche brighter than the wall next to it", () => {
    const niche = { place: [-8, 120, 55], normal: [0, 0, 1] } as const;
    const wall = { place: [0, 120, 40], normal: [1, 0, 0] } as const;
    const { light } = bakeLight(questionAbout([niche, wall]));
    expect(light[0]).toBeGreaterThan(light[3] ?? Number.POSITIVE_INFINITY);
  });

  it.each([
    { edge: "the gallery wall", place: [0, 150, 0], normal: [0, 0, 1], away: [1, 150, 0] },
    { edge: "the floor", place: [0, 0, 30], normal: [0, 1, 0], away: [1, 0, 30] },
    { edge: "the ceiling", place: [0, 270, 120], normal: [0, -1, 0], away: [1, 270, 120] },
  ] as const)("lets no light from outside leak in along $edge", ({ place, normal, away }) => {
    const { light } = bakeLight(questionAbout([{ place, normal }, { place: away, normal }]));
    expect((light[0] ?? 0) / (light[3] ?? 1)).toBeCloseTo(1, 1);
  });

  it("shows no steps in the light on a wall", () => {
    const { light } = bakeLight(sheetAround([190, 150, 0]));
    const greens = Array.from({ length: COLUMNS * ROWS }, (_, i) => light[i * 3 + 1] ?? 0);
    const steps = greens.flatMap((value, i) => (i % COLUMNS === 0 ? [] : [Math.abs(value / (greens[i - 1] ?? value) - 1)]));
    expect(Math.max(...steps)).toBeLessThan(0.03);
  });

  it("closes the light on a round sheet, where its last column meets its first", () => {
    const columns = 25;
    const points = [60, 40, 20].flatMap((radius) =>
      Array.from({ length: columns }, (_, column) => {
        const angle = (column / (columns - 1)) * 2 * Math.PI;
        const place: Triple = [90 + radius * Math.cos(angle), 1, 120 + radius * Math.sin(angle)];
        return { place, normal: [0, 1, 0] as Triple };
      }),
    );
    const { light } = bakeLight({ ...questionAbout(points), sheets: [{ first: 0, columns, rows: 3, isRound: true }] });
    for (const row of [0, 1, 2]) {
      const [first, last] = [row * columns, (row + 1) * columns - 1].map((point) => light.slice(point * 3, point * 3 + 3));
      expect(last).toEqual(first);
    }
  });

  it("warms the sun", () => {
    const [red, , blue] = bakeLight(questionAbout([REFERENCE])).sun;
    expect(red).toBeGreaterThan(blue);
  });
});
