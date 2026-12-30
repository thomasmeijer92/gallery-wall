import { describe, expect, it } from "vitest";
import { pinsInForce, setPin } from "./pins";
import { countOf, type Counted, type Pin } from "./solve";
import { solve } from "./solve.fixture";

const total: Pin = { of: "total", count: 17, seed: 1 };
const large: Pin = { of: "large", count: 4, seed: 1 };
const small: Pin = { of: "small", count: 12, seed: 1 };

describe("the pins to show", () => {
  it("are the ones that the layout meets for as long as the user sets no other", () => {
    const pins = [total, large, small];
    const met = [large, { ...small, count: 9 }];
    expect(pinsInForce(pins, pins, met)).toBe(met);
  });
});

describe("the pins to show while a layout for other pins is on its way", () => {
  it("are the newest one and the ones that the last layout met", () => {
    expect(pinsInForce([total, large, small], [total, large], [large])).toEqual([large, small]);
  });

  it("show the count that the user has just set, also when the last layout met another", () => {
    expect(pinsInForce([large, small], [large], [large, { ...small, count: 9 }])).toEqual([large, small]);
  });

  it("keep the count that an older one had to move to", () => {
    const moved = { ...small, count: 9 };
    expect(pinsInForce([small, large], [small], [moved])).toEqual([moved, large]);
    expect(pinsInForce([small], [small, large], [moved, large])).toEqual([moved]);
  });

  it("lose a pin as soon as the user lets go of it", () => {
    expect(pinsInForce([large], [large, small], [large, small])).toEqual([large]);
    expect(pinsInForce([], [large], [large])).toEqual([]);
  });
});

describe("setting a number", () => {
  it("puts it last, because the newest wish wins", () => {
    expect(setPin([total, large], [total, large], { ...total, count: 12 })).toEqual([large, { ...total, count: 12 }]);
    expect(setPin([large], [large], small)).toEqual([large, small]);
  });

  it.each(["total", "small", "medium", "large"] as const satisfies readonly Counted[])(
    "gives the wall back after a step up or down and back again, also later than the lock on %s",
    (of) => {
      for (const seed of [1, 2, 3, 4]) {
        const room = { idealHeight: 75, seed };
        const locked = setPin([], [], { of, count: countOf(solve(room).mix, of), seed });
        for (const presses of [0, 1, 2, 5]) {
          const now = { ...room, seed: seed + presses };
          const wall = solve({ ...now, pins: locked });
          const count = countOf(wall.mix, of);
          const steps = wall.counts[of];
          for (const step of [steps[steps.indexOf(count) - 1], steps[steps.indexOf(count) + 1]]) {
            if (step === undefined) continue;
            const away = setPin(locked, wall.pins, { of, count: step, seed: now.seed });
            const back = setPin(away, solve({ ...now, pins: away }).pins, { of, count, seed: now.seed });
            expect(solve({ ...now, pins: back }).frames).toEqual(wall.frames);
          }
        }
      }
    },
  );
});
