import { describe, expect, it } from "vitest";
import { FRAME_COLOURS } from "../look/colours";
import { colourName, lookName, shoppingList, type FrameGroup } from "./shoppingList";
import { wallOf } from "./wall.fixture";

const sum = (groups: readonly FrameGroup[]) => groups.reduce((count, group) => count + group.count, 0);

describe("the shopping list", () => {
  it.each([5, 18, 23])("counts every frame of a wall with %i frames once", (count) => {
    const { layout, outfits } = wallOf({ count });
    const { toBuy, owned } = shoppingList(layout, outfits);
    expect(sum(toBuy) + sum(owned)).toBe(layout.frames.length);
    expect(sum(owned)).toBe(2);
    expect(sum(toBuy)).toBe(layout.frames.length - 2);
  });

  it("keeps one line per size, edge, and colour", () => {
    const { layout, outfits } = wallOf({ count: 18 });
    const { toBuy, owned } = shoppingList(layout, outfits);
    for (const [groups, isOwned] of [
      [toBuy, false],
      [owned, true],
    ] as const) {
      const lines = groups.map(({ format, edge, colour }) => `${format}-${edge}-${colour}`);
      expect(new Set(lines).size).toBe(lines.length);
      for (const group of groups) {
        const same = layout.frames.filter(
          (frame) =>
            frame.owned === isOwned &&
            frame.format === group.format &&
            outfits.get(frame.id)?.edge === group.edge &&
            outfits.get(frame.id)?.colour === group.colour,
        );
        expect(same).toHaveLength(group.count);
      }
    }
  });

  it("puts the largest frames first", () => {
    const { layout, outfits } = wallOf({ count: 23 });
    const areas = shoppingList(layout, outfits).toBuy.map(({ format }) => {
      const [short = "0", long = "0"] = format.split("x");
      return Number(short) * Number(long);
    });
    expect(areas).toEqual([...areas].sort((a, b) => b - a));
  });

  it("names the colours in Dutch and falls back to the hex code", () => {
    expect(FRAME_COLOURS.map(({ hex }) => colourName(hex))).toContain("Blauw");
    expect(colourName("#123456")).toBe("#123456");
  });

  it("names the edge and the colour of a frame in one go", () => {
    expect(lookName({ edge: "wavy", colour: "#2f6db5" })).toBe("golfrand, blauw");
    expect(lookName({ edge: "straight", colour: "#123456" })).toBe("strakke rand, #123456");
  });

  it("counts a wall without gaps between the frames", () => {
    const { layout, outfits } = wallOf({ count: 18, gap: 0 });
    const { toBuy, owned } = shoppingList(layout, outfits);
    expect(sum(toBuy) + sum(owned)).toBe(layout.frames.length);
  });
});
