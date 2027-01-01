import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Room } from "../design/design";
import { groupSolids, isBlocked } from "../light/solids";
import type { Triple } from "../light/triple";
import { cotPlace } from "./furniture";
import { chairPiece, legsOf, seatPlace } from "./seat";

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

  it("puts the shadows of four legs under the chair", () => {
    expect(legsOf(seat).filter(({ at }) => hits(at))).toHaveLength(4);
  });
});

describe("seatPlace", () => {
  it.each([
    ["narrow", withCotAt(100)],
    ["shallow", withCotAt(130, { depth: 130 })],
  ])("leaves a %s room without a chair", (_, measured) => {
    expect(seatPlace(measured)).toBeNull();
  });
});
