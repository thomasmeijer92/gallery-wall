import { describe, expect, it } from "vitest";
import { aboveBlock } from "./aboveBlock";
import { LABEL_PX, TICK_PX } from "./Measure";

/** Half the height of the letters in a label, less the half pixel that nobody sees. */
const HALF_TEXT = 6.5;

describe("the measurements above the frames", () => {
  it("keep the label for the space clear of the ceiling and of the line for the width", () => {
    for (let space = LABEL_PX.height; space <= 400; space++) {
      const { line, labelAt } = aboveBlock(space);
      const middle = (1 - labelAt) * space;
      expect(middle + HALF_TEXT).toBeLessThan(space);
      expect(middle - HALF_TEXT).toBeGreaterThan(line + TICK_PX);
    }
  });

  it("leave the width out when there is no room for it", () => {
    expect(aboveBlock(20).hasWidth).toBe(false);
    expect(aboveBlock(LABEL_PX.height).hasWidth).toBe(true);
  });
});
