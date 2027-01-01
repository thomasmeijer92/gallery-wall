import { describe, expect, it } from "vitest";
import { opennessTowards } from "./windowOpening";

const OPENING = { near: 50, far: 190, bottom: 20, top: 230, blind: 130 };

describe("opennessTowards", () => {
  it("lets everything through below the blind", () => {
    expect(opennessTowards(OPENING, 129, 2)).toBe(1);
  });

  it("stops steep light at the slats of the blind and lets level light through", () => {
    expect(opennessTowards(OPENING, 200, 0)).toBe(1);
    expect(opennessTowards(OPENING, 200, 0.4)).toBeCloseTo(0.55, 2);
    expect(opennessTowards(OPENING, 200, -3)).toBe(0);
  });
});
