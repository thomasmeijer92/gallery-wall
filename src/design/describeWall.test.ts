import { describe, expect, it } from "vitest";
import { solveLayout } from "../layout/solve";
import { describeWall } from "./describeWall";
import { EXAMPLE_DESIGN, layoutRequestFor } from "./design";

const layout = solveLayout(layoutRequestFor(EXAMPLE_DESIGN.room, EXAMPLE_DESIGN.hanging));

describe("the wall in words", () => {
  it("counts the frames and gives the size and the height of the block", () => {
    expect(describeWall(layout, 135, 0)).toMatch(/^met \d+ lijsten in een blok van \d+ bij \d+ cm, onderkant op 135 cm$/);
  });

  it("tells how many frames hold a photo of the visitor", () => {
    expect(describeWall(layout, 135, 3)).toMatch(/^met \d+ lijsten, waarvan 3 met een eigen foto, in een blok/);
  });

  it("speaks of one frame and of none", () => {
    const single = layout && { ...layout, frames: layout.frames.slice(0, 1) };
    expect(describeWall(single, 135, 0)).toMatch(/^met 1 lijst in/);
    expect(describeWall(null, 135, 0)).toBe("zonder lijsten");
  });
});
