import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Room } from "../design/design";
import { lampPlace, lampSurfaces } from "./lamp";
import { tileOf } from "./paint";
import { composePhoto } from "./photo";
import { sizeOf, wrongWayRound } from "./testGeometry";

const { room } = EXAMPLE_DESIGN;
const surfacesIn = (measured: Room) => {
  const lamp = lampPlace(measured);
  return lamp ? lampSurfaces(lamp) : [];
};

const WIDTHS = [200, 380, 800];
const CEILINGS = [230, 240, 250, 265, 400];
const DEPTHS = [200, 260, 320, 700];
const ROOMS = WIDTHS.flatMap((wallWidth) => CEILINGS.flatMap((ceiling) => DEPTHS.map((depth) => ({ ...room, wallWidth, ceiling, depth }))));

describe("the lamp", () => {
  it("hangs from the ceiling and leaves the whole gallery wall in view, in every room", () => {
    const hanging = ROOMS.map((measured) => ({ measured, surfaces: surfacesIn(measured) })).filter(({ surfaces }) => surfaces.length > 0);
    expect(hanging.length).toBeGreaterThan(ROOMS.length / 2);
    for (const { measured, surfaces } of hanging) {
      const [, height, far] = composePhoto(measured, 1).eye;
      const seenAt = surfaces.flatMap(({ geometry }) => {
        const place = geometry.getAttribute("position");
        return Array.from({ length: place.count }, (_, i) => height + ((place.getY(i) - height) * far) / (far - place.getZ(i)));
      });
      expect(Math.min(...seenAt)).toBeGreaterThan(measured.ceiling - 0.01);
      expect(Math.max(...surfaces.map(({ geometry }) => sizeOf(geometry).max[1] ?? 0))).toBeCloseTo(measured.ceiling, 3);
    }
  });

  it("faces outwards, also on the inside of its shade", () => {
    expect(surfacesIn(room).map(({ geometry }) => wrongWayRound(geometry))).toEqual([0, 0, 0, 0]);
  });

  it("hangs from a cord that shows, however low the room is", () => {
    const cords = ROOMS.flatMap((measured) => lampPlace(measured)?.cord ?? []);
    expect(Math.min(...cords)).toBeGreaterThanOrEqual(5);
  });

  it("shows its whole weave, down to the rim, in every size", () => {
    const weaves = ROOMS.map(surfacesIn).flatMap(([shade]) => {
      if (!shade) return [];
      const down = shade.geometry.getAttribute("uv");
      return Math.max(...Array.from({ length: down.count }, (_, i) => down.getY(i)));
    });
    for (const rim of weaves) expect(rim).toBeCloseTo(weaves[0] ?? 0, 3);
  });

  it("closes its weave all the way around", () => {
    const [shade] = surfacesIn(room);
    const around = shade?.geometry.getAttribute("uv");
    const end = Math.max(...Array.from({ length: around?.count ?? 0 }, (_, i) => around?.getX(i) ?? 0));
    const tiles = end / tileOf("wicker")[0];
    expect(tiles).toBeGreaterThan(0);
    expect(tiles).toBeCloseTo(Math.round(tiles), 5);
  });

  it("stays away when it would hang in front of the wall", () => {
    expect(surfacesIn({ ...room, depth: 130 })).toEqual([]);
  });
});
