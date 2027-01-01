import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Room } from "../design/design";
import { frontPicture } from "./frontPicture";

const { room } = EXAMPLE_DESIGN;
const PHONE = { width: 374, height: 346 };
const SMALL_PHONE = { width: 304, height: 280 };
const LAPTOP = { width: 850, height: 780 };

/** The pixels between the place for the frames and the edge of the drawing, on both sides. */
function besidePx({ from, to }: Room, { x, width, cmPerPixel }: ReturnType<typeof frontPicture>) {
  return { left: (from - x) / cmPerPixel, right: (x + width - to) / cmPerPixel };
}

describe("the front view", () => {
  it("has room for the measurements beside the frames on every screen, also in a corner of the wall", () => {
    const rooms = [
      room,
      { ...room, from: 0 },
      { ...room, to: room.wallWidth },
      { ...room, wallWidth: 280, from: 0, to: 280 },
      { ...room, wallWidth: 900, from: 0, to: 900 },
    ];
    for (const size of [PHONE, SMALL_PHONE, LAPTOP]) {
      for (const one of rooms) {
        const { left, right } = besidePx(one, frontPicture(one, size));
        expect(left).toBeGreaterThan(41.9);
        expect(right).toBeGreaterThan(27.9);
      }
    }
  });

  it("has room for the measurement beside narrow frames in the corner, clear of the one in the middle", () => {
    const narrow = { ...room, wallWidth: 1000, from: 960, to: 1000, cot: { ...room.cot, width: 40 } };
    for (const size of [PHONE, SMALL_PHONE, LAPTOP]) {
      const { x, width, cmPerPixel } = frontPicture(narrow, size);
      expect((x + width - 980) / cmPerPixel).toBeGreaterThan(44.9);
    }
  });

  it("shows the wall as large as it can when the measurements fit beside the frames anyway", () => {
    expect(frontPicture(room, PHONE).width).toBe(room.wallWidth + 24);
    expect(frontPicture(room, LAPTOP).width).toBe(room.wallWidth + 24);
  });
});
