import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Room } from "../design/design";
import { groupSolids, isBlocked } from "../light/solids";
import { modelRoom } from "./model";

const { room } = EXAMPLE_DESIGN;
const SMALL: Room = {
  ...room,
  wallWidth: 200,
  ceiling: 210,
  depth: 200,
  from: 20,
  to: 180,
  window: { from: 5, width: 90, sill: 20, height: 170 },
};
const LARGE: Room = {
  ...room,
  wallWidth: 600,
  ceiling: 350,
  depth: 600,
  from: 30,
  to: 570,
  window: { from: 150, width: 300, sill: 80, height: 200 },
};

describe.each([
  ["the example", room],
  ["a small room", SMALL],
  ["a large room", LARGE],
])("modelRoom for %s", (_, measured) => {
  const { surfaces, sheets, furniture } = modelRoom(measured);

  it("gives every point a real place, direction, and openness", () => {
    for (const { geometry } of surfaces) {
      for (const name of ["position", "normal", "openness"]) {
        expect(Array.from(geometry.getAttribute(name).array).every(Number.isFinite), name).toBe(true);
      }
    }
  });

  it("points at sheets that lie within the list of points and do not overlap", () => {
    const points = surfaces.reduce((sum, { geometry }) => sum + geometry.getAttribute("position").count, 0);
    let end = 0;
    for (const { first, columns, rows } of sheets) {
      expect(first).toBeGreaterThanOrEqual(end);
      end = first + columns * rows;
    }
    expect(end).toBeLessThanOrEqual(points);
  });

  it("knows which sheets go all the way around, so that the light on them shows no seam", () => {
    const places = surfaces.flatMap(({ geometry }) => Array.from(geometry.getAttribute("position").array));
    const pointAt = (index: number) => places.slice(index * 3, index * 3 + 3);
    const closed = sheets.filter(({ first, columns }) =>
      pointAt(first).every((value, axis) => Math.abs(value - (pointAt(first + columns - 1)[axis] ?? 0)) < 0.01),
    );
    expect(closed.length).toBeGreaterThan(0);
    expect(sheets.filter(({ isRound }) => isRound)).toEqual(closed);
  });

  it("starts no light inside a mattress or a cushion, not even at its rounded edges", () => {
    const solids = groupSolids(furniture);
    const soft = surfaces.filter(({ finish }) => finish === "sheet" || finish === "boucle");
    const places = soft.map(({ geometry }) => geometry.getAttribute("position"));
    const inside = places.flatMap((place) =>
      Array.from({ length: place.count }, (_, i) => [place.getX(i), place.getY(i), place.getZ(i)] as const).filter((point) =>
        isBlocked(solids, point, [1e-9, 1e-9, 1e-9], 1),
      ),
    );
    expect(places.length).toBeGreaterThan(0);
    expect(inside).toEqual([]);
  });

  it("keeps the furniture inside the room", () => {
    for (const { whole } of groupSolids(furniture)) {
      const { min, max } = whole;
      expect(Math.min(...min)).toBeGreaterThanOrEqual(0);
      expect(max[0]).toBeLessThanOrEqual(measured.wallWidth);
      expect(max[1]).toBeLessThanOrEqual(measured.ceiling);
      expect(max[2]).toBeLessThanOrEqual(measured.depth);
    }
  });
});
