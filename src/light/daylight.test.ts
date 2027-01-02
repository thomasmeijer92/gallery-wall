import { describe, expect, it } from "vitest";
import { simulateDaylight, type DaylitRoom } from "./daylight";
import type { Triple } from "./triple";

const GREY: Triple = [0.6, 0.6, 0.6];
const ROOM: DaylitRoom = {
  size: [380, 270, 320],
  window: { near: 55, far: 195, bottom: 20, top: 230, blind: 130 },
  sun: [-0.74, 0.4, 0.54],
  reflectance: { walls: GREY, floor: [0.9, 0.6, 0.3], ceiling: [0.3, 0.6, 0.9], furniture: GREY },
  furniture: [],
};
const TOWARDS_ROOM: Triple = [0, 0, 1];
const UP: Triple = [0, 1, 0];
const DOWN: Triple = [0, -1, 0];

const green = ([, value]: Triple) => value;

describe("simulateDaylight", () => {
  const daylight = simulateDaylight(ROOM);

  it("makes the gallery wall darker the further it is from the window", () => {
    const [near = 0, middle = 0, far = 0] = [60, 190, 340].map((x) => green(daylight.at([x, 150, 0], TOWARDS_ROOM)));
    expect(near).toBeGreaterThan(middle);
    expect(middle).toBeGreaterThan(far);
    expect(far).toBeGreaterThan(0);
  });

  it("spreads the light evenly next to a window in the corner", () => {
    const cornered = simulateDaylight({ ...ROOM, window: { ...ROOM.window, near: 4, far: 144 } });
    const column = Array.from({ length: 17 }, (_, i) => green(cornered.at([5, 40 + i * 5, 0], TOWARDS_ROOM)));
    expect(Math.max(...column) / Math.min(...column)).toBeLessThan(2.5);
  });

  it("reaches corners that see no window, because light bounces between the walls", () => {
    expect(green(daylight.at([0, 250, 300], [1, 0, 0]))).toBeGreaterThan(0.05);
  });

  it("gets brighter when the walls send back more light", () => {
    const white: Triple = [0.85, 0.85, 0.85];
    const bright = simulateDaylight({ ...ROOM, reflectance: { ...ROOM.reflectance, walls: white } });
    expect(green(bright.at([340, 150, 0], TOWARDS_ROOM))).toBeGreaterThan(green(daylight.at([340, 150, 0], TOWARDS_ROOM)));
  });

  it("gives what looks down the colour of the floor, and what looks up that of the ceiling", () => {
    const halfway: Triple = [190, 135, 160];
    const [down, up] = [daylight.at(halfway, DOWN), daylight.at(halfway, UP)];
    expect(down[0]).toBeGreaterThan(down[2]);
    expect(up[0]).toBeLessThan(up[2]);
  });

  it("puts a shadow under furniture", () => {
    const box = [{ min: [150, 10, 100], max: [250, 60, 200] }] as const;
    const furnished = simulateDaylight({ ...ROOM, furniture: [{ parts: box }] });
    expect(green(furnished.at([200, 0, 150], UP))).toBeLessThan(green(daylight.at([200, 0, 150], UP)) / 2);
  });

  it("gives every surface a finite amount of light, also right in the corners", () => {
    const corner = daylight.at([0, 0, 0], UP);
    expect(corner.every((value) => Number.isFinite(value) && value >= 0)).toBe(true);
  });
});
