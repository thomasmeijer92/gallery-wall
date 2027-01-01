import { describe, expect, it } from "vitest";
import type { StoredPicture } from "./picture";
import { pictureStore } from "./store";

const PICTURE: StoredPicture = {
  id: "1",
  name: "beach.jpg",
  blob: new Blob([new Uint8Array([1, 2, 3])], { type: "image/jpeg" }),
  width: 1600,
  height: 1200,
  focus: { x: 0.5, y: 0.5 },
  addedAt: 1,
};

describe("pictureStore without storage", () => {
  it("says that a picture is not kept", async () => {
    expect(await pictureStore().keep([PICTURE])).toBe(false);
  });

  it("has nothing to give back", async () => {
    expect(await pictureStore().load()).toEqual([]);
  });
});
