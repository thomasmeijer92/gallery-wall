import { describe, expect, it } from "vitest";
import { cropFor, cropLoss } from "./crop";
import type { Picture } from "./picture";

function picture(width: number, height: number, x = 0.5, y = 0.5): Picture {
  return { id: "p", name: "p.jpg", url: "blob:p", blob: new Blob(), width, height, focus: { x, y }, addedAt: 1 };
}

describe("cropFor", () => {
  it("keeps the proportions of the sheet", () => {
    const crop = cropFor(picture(1600, 1200), 50, 70);
    expect(crop.width / crop.height).toBeCloseTo(50 / 70, 10);
  });

  it("keeps the whole picture when it already has the proportions of the sheet", () => {
    expect(cropFor(picture(800, 1200), 40, 60)).toEqual({ x: 0, y: 0, width: 800, height: 1200 });
  });

  it("cuts the sides of a wide picture in an upright frame", () => {
    const crop = cropFor(picture(1600, 1200), 50, 70);
    expect(crop.height).toBe(1200);
    expect(crop.width).toBeLessThan(1600);
  });

  it("cuts the top and the bottom of an upright picture in a wide frame", () => {
    const crop = cropFor(picture(1200, 1600), 70, 50);
    expect(crop.width).toBe(1200);
    expect(crop.height).toBeLessThan(1600);
  });

  it("centres the crop on the focus", () => {
    const crop = cropFor(picture(2000, 1000, 0.5, 0.5), 50, 50);
    expect(crop.x + crop.width / 2).toBeCloseTo(1000, 10);
  });

  it("moves the crop towards a focus that is off centre", () => {
    const crop = cropFor(picture(2000, 1000, 0.25, 0.5), 50, 50);
    expect(crop.x + crop.width / 2).toBeCloseTo(500, 10);
  });

  it("stays inside the picture when the focus sits in a corner", () => {
    for (const [x, y] of [
      [0, 0],
      [1, 1],
      [0, 1],
    ] as const) {
      const crop = cropFor(picture(2000, 1000, x, y), 50, 70);
      expect(crop.x).toBeGreaterThanOrEqual(0);
      expect(crop.y).toBeGreaterThanOrEqual(0);
      expect(crop.x + crop.width).toBeLessThanOrEqual(2000);
      expect(crop.y + crop.height).toBeLessThanOrEqual(1000);
    }
  });
});

describe("cropLoss", () => {
  it("is nothing when the picture fits the sheet", () => {
    expect(cropLoss(picture(800, 1200), 40, 60)).toBeCloseTo(0, 10);
  });

  it("grows as the shapes differ more", () => {
    const upright = picture(1000, 2000);
    expect(cropLoss(upright, 50, 70)).toBeLessThan(cropLoss(upright, 70, 50));
  });
});
