import { describe, expect, it } from "vitest";
import { freshPictureId, isStoredPicture, type StoredPicture } from "./picture";

const STORED: StoredPicture = {
  id: "1",
  name: "beach.jpg",
  blob: new Blob([new Uint8Array([1, 2, 3])], { type: "image/jpeg" }),
  width: 1600,
  height: 1200,
  focus: { x: 0.4, y: 0.5 },
  addedAt: 1,
};

describe("isStoredPicture", () => {
  it("takes a record that this tool wrote", () => {
    expect(isStoredPicture(STORED)).toBe(true);
  });

  it("turns down anything that is not a record", () => {
    for (const value of [null, undefined, 3, "beach.jpg", []]) expect(isStoredPicture(value)).toBe(false);
  });

  it("turns down a record that misses a field", () => {
    for (const field of ["id", "name", "blob", "width", "height", "focus", "addedAt"] as const) {
      const { [field]: _gone, ...rest } = STORED;
      expect(isStoredPicture(rest)).toBe(false);
    }
  });

  it("turns down a focus outside the picture", () => {
    expect(isStoredPicture({ ...STORED, focus: { x: 1.4, y: 0.5 } })).toBe(false);
  });

  it("turns down sides that make no picture", () => {
    expect(isStoredPicture({ ...STORED, width: 0 })).toBe(false);
    expect(isStoredPicture({ ...STORED, height: Number.NaN })).toBe(false);
  });
});

describe("freshPictureId", () => {
  it("gives every picture a name of its own", () => {
    const ids = Array.from({ length: 1000 }, freshPictureId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("asks nothing of crypto, which a page over plain http does not have", () => {
    const crypto = globalThis.crypto;
    Reflect.deleteProperty(globalThis, "crypto");
    try {
      expect(freshPictureId()).toMatch(/^[0-9a-z]+-[0-9a-z]+-[0-9a-z]+$/);
    } finally {
      Object.defineProperty(globalThis, "crypto", { value: crypto, configurable: true });
    }
  });
});
