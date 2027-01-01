import { describe, expect, it } from "vitest";
import { drawMotif, MOTIFS } from "./motifs";

describe.each(MOTIFS)("the %s motif", (motif) => {
  it.each([
    [10, 15],
    [46, 66],
    [66, 46],
    [46, 46],
  ])("draws only real numbers on a sheet of %i by %i cm", (width, height) => {
    const shapes = drawMotif(motif, width, height);
    expect(shapes.length).toBeGreaterThan(0);
    for (const { d, fill, stroke } of shapes) {
      expect(d).not.toMatch(/NaN|undefined|Infinity/);
      expect(fill ?? stroke).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});
