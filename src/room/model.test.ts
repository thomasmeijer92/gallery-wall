import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Room } from "../design/design";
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

  it("starts no light inside the mattress, not even at its rounded edges", () => {
    const places = surfaces.find(({ finish }) => finish === "sheet")?.geometry.getAttribute("position");
    const inside = Array.from({ length: places?.count ?? 0 }, (_, i) => places?.getX(i) ?? 0).filter((x, i) => {
      const [y, z] = [places?.getY(i) ?? 0, places?.getZ(i) ?? 0];
      return furniture
        .flat()
        .some(({ min, max }) => x > min[0] && x < max[0] && y > min[1] && y < max[1] && z > min[2] && z < max[2]);
    });
    expect(places?.count).toBeGreaterThan(0);
    expect(inside).toEqual([]);
  });

  it("keeps the furniture inside the room", () => {
    for (const { min, max } of furniture.flat()) {
      expect(Math.min(...min)).toBeGreaterThanOrEqual(0);
      expect(max[0]).toBeLessThanOrEqual(measured.wallWidth);
      expect(max[1]).toBeLessThanOrEqual(measured.ceiling);
      expect(max[2]).toBeLessThanOrEqual(measured.depth);
    }
  });
});
