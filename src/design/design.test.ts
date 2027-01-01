import { describe, expect, it } from "vitest";
import { solveLayout } from "../layout/solve";
import { EXAMPLE_DESIGN, layoutRequestFor, socketsOf } from "./design";
import { mostClearance } from "./limits";
import { reachNote } from "./reach";

const { room, hanging } = EXAMPLE_DESIGN;

describe("the space for the gallery wall", () => {
  it("starts at the clearance above the cot and stays 20 cm under the ceiling", () => {
    const { maxWidth, maxHeight } = layoutRequestFor(room, hanging);
    expect(maxWidth).toBe(310);
    expect(80 + 50 + maxHeight + 20).toBe(270);
  });

  it("aims for a block around eye level, and for one that still holds two rows when the cot is in the way", () => {
    const aboveLowCot = { ...room, cot: { ...room.cot, height: 50 } };
    expect(layoutRequestFor(aboveLowCot, hanging).idealHeight).toBe(2 * (150 - 100));
    expect(layoutRequestFor(room, hanging).idealHeight).toBe(75);
    expect(layoutRequestFor({ ...room, ceiling: 205 }, hanging).idealHeight).toBe(55);
  });

  it("still holds the owned frames at the highest clearance, and no longer above it", () => {
    const clearance = mostClearance(room, hanging);
    expect(solveLayout(layoutRequestFor(room, { ...hanging, clearance }))).not.toBeNull();
    expect(solveLayout(layoutRequestFor(room, { ...hanging, clearance: clearance + 1 }))).toBeNull();
  });
});

describe("the sockets", () => {
  it("sit at the ends of the place for the frames, and never in a corner", () => {
    expect(socketsOf(room)).toEqual([room.from, room.to]);
    expect(socketsOf({ ...room, from: 0 })).toEqual([room.to]);
    expect(socketsOf({ ...room, from: 7, to: room.wallWidth - 7 })).toEqual([]);
  });
});

describe("the note about reach", () => {
  it("names the ages that reach the underside", () => {
    for (const underside of [120, 130]) expect(reachNote(underside, 30)).toContain("van 2 reikt vanaf de matras gemiddeld al tot 130");
    for (const underside of [131, 140]) expect(reachNote(underside, 30)).toContain("van 3 al tot 140\u00a0cm");
    expect(reachNote(141, 30)).toContain("Ongeveer de helft reikt hoger");
  });

  it("never promises that the frames stay out of reach", () => {
    for (let underside = 60; underside <= 220; underside++) {
      expect(reachNote(underside, 30)).not.toMatch(/buiten bereik|veilig/);
    }
  });
});
