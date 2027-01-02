import { describe, expect, it, vi } from "vitest";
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

describe("pictureStore in Safari's engine", () => {
  it("hands out pictures that outlive their record", async () => {
    vi.stubGlobal("indexedDB", safariHolding(PICTURE));
    const store = pictureStore();
    const [picture] = await store.load();
    await store.drop([PICTURE.id]);
    expect(picture && [...new Uint8Array(await picture.blob.arrayBuffer())]).toEqual([1, 2, 3]);
    expect(await store.load()).toEqual([]);
  });
});

/** A database that holds one picture, and throws its bytes away together with the record. */
function safariHolding(picture: StoredPicture) {
  const records = [{ ...picture, blob: new Blob([picture.blob]) }];
  const shelf = {
    getAll: () => ({ result: [...records] }),
    delete() {
      const isGone = () => Promise.reject(new DOMException("The file is gone", "NotFoundError"));
      for (const { blob } of records.splice(0)) blob.arrayBuffer = isGone;
      return { result: undefined };
    },
  };
  const database = {
    transaction() {
      const transaction = { objectStore: () => shelf, oncomplete: () => {} };
      queueMicrotask(() => transaction.oncomplete());
      return transaction;
    },
  };
  return {
    open() {
      const request = { result: database, onsuccess: () => {} };
      queueMicrotask(() => request.onsuccess());
      return request;
    },
  };
}
