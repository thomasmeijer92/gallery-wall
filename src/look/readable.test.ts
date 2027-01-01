import { describe, expect, it } from "vitest";
import { contrastOf, readableOn } from "./readable";

describe("a readable colour for text", () => {
  it("measures contrast the way WCAG does", () => {
    expect(contrastOf("#ffffff", "#000000")).toBeCloseTo(21);
    expect(contrastOf("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrastOf("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });

  it("keeps the ink of the page on a light wall and turns white on a dark one", () => {
    expect(readableOn("#e6dccb")).toBe("#262626");
    expect(readableOn("#2f4a3a")).toBe("#ffffff");
  });

  it("stays readable on every wall", () => {
    const steps = ["00", "33", "66", "77", "88", "99", "cc", "ff"];
    const walls = steps.flatMap((red) => steps.flatMap((green) => steps.map((blue) => `#${red}${green}${blue}`)));
    const worst = Math.min(...walls.map((wall) => contrastOf(readableOn(wall), wall)));
    expect(worst).toBeGreaterThanOrEqual(4.5);
  });
});
