import { describe, expect, it } from "vitest";
import { pinsInForce } from "./pins";
import type { Pin } from "./solve";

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

  it("lose a pin as soon as the user lets go of it", () => {
    expect(pinsInForce([large], [large, small], [large, small])).toEqual([large]);
    expect(pinsInForce([], [large], [large])).toEqual([]);
  });
});
