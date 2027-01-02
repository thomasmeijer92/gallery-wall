import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Room } from "../design/design";
import { groupSolids, isBlocked } from "../light/solids";
import type { Triple } from "../light/triple";
import { LEAST_CLEARANCE } from "../design/limits";
import { cotPlace } from "./furniture";
import { chairPiece, legsOf, seatPlace, tableSurfaces } from "./seat";
import { sizeOf } from "./testGeometry";

const { room } = EXAMPLE_DESIGN;
const withCotAt = (left: number, change: Partial<Room> = {}): Room => ({
  ...room,
  wallWidth: 2 * left + room.cot.width,
  from: 0,
  to: 2 * left + room.cot.width,
  ...change,
});

describe.each([116, 118, 127, 160, 400])("seatPlace with %d cm beside the cot", (left) => {
  const measured = withCotAt(left);
  const seat = seatPlace(measured);
  if (!seat) throw new Error("This room has space for a chair");
  const chair = groupSolids([chairPiece(seat)]);
  const hits = ([x, , z]: Triple) => isBlocked(chair, [x, -1, z], [0, 1, 0], 200);

  it("keeps the chair between the wall with the window and the cot", () => {
    const [min = 0, max = 0] = chair.flatMap(({ whole }) => [whole.min[0], whole.max[0]]);
    expect(min).toBeGreaterThan(0);
    expect(max).toBeLessThan(cotPlace(measured).left);
  });

  it("leaves the table free of the chair", () => {
    const edge = Array.from({ length: 72 }, (_, i) => (i / 36) * Math.PI);
    const around = edge.map((angle): Triple => [seat.table.x + 22 * Math.cos(angle), 0, seat.table.z + 22 * Math.sin(angle)]);
    expect(around.filter(hits)).toEqual([]);
    expect(Math.min(...around.map(([, , z]) => z))).toBeGreaterThan(0);
  });

  it("crosses the bars under the table in the middle", () => {
    const steel = tableSurfaces(seat).filter(({ finish }) => finish === "steel").map(({ geometry }) => sizeOf(geometry));
    const bars = steel.filter(({ min, max }) => min[1] > 0 && max[1] - min[1] < 2);
    expect(bars).toHaveLength(2);
    for (const { min, max } of bars) {
      expect((min[0] + max[0]) / 2).toBeCloseTo(seat.table.x, 3);
      expect((min[2] + max[2]) / 2).toBeCloseTo(seat.table.z, 3);
    }
  });

  it("sinks the cushion between the rails of the chair, so that no slit shows above them", () => {
    const { parts } = chairPiece(seat);
    const undersideOfCushion = Math.min(...parts.filter(({ finish }) => finish === "boucle").map(({ min }) => min[1]));
    const rails = parts.filter(({ finish, min }) => finish === "beech" && min[1] > 0 && min[1] < undersideOfCushion);
    expect(rails).toHaveLength(4);
    for (const { max } of rails) expect(max[1] - undersideOfCushion).toBeGreaterThan(0.5);
  });

  it("puts the shadows of four legs under the chair", () => {
    expect(legsOf(seat).filter(({ at }) => hits(at))).toHaveLength(4);
  });
});

describe("seatPlace", () => {
  it.each([40, 59, 60, 95])("hides no frame above a cot of %d cm high, however low the frames hang", (height) => {
    const seat = seatPlace(withCotAt(130, { cot: { ...room.cot, height, mattress: 20 } }));
    const top = seat ? Math.max(...chairPiece(seat).parts.map(({ max }) => max[1])) : 0;
    expect(top).toBeLessThanOrEqual(height + LEAST_CLEARANCE);
  });

  it.each([
    ["narrow", withCotAt(100)],
    ["shallow", withCotAt(130, { depth: 130 })],
  ])("leaves a %s room without a chair", (_, measured) => {
    expect(seatPlace(measured)).toBeNull();
  });
});
