import { describe, expect, it } from "vitest";
import type { PlacedFrame } from "../layout/solve";
import { hangPictures } from "./hangPictures";
import type { Picture } from "./picture";

function frame(id: string, x: number, width: number, height: number): PlacedFrame {
  return { id, x, y: 0, width, height, format: "30x40", owned: false };
}

function picture(id: string, width: number, height: number): Picture {
  const focus = { x: 0.5, y: 0.5 };
  return { id, name: `${id}.jpg`, url: `blob:${id}`, blob: new Blob(), width, height, focus, addedAt: 1 };
}

/** Six frames of the same shape in a row, so only the spread over the wall can decide between them. */
const ROW = Array.from({ length: 6 }, (_, i) => frame(`row-${i}`, i * 45, 40, 50));
const THREE = [picture("a", 1200, 1600), picture("b", 1600, 1200), picture("c", 1500, 1500)];

describe("hangPictures", () => {
  it("hangs nothing without frames or without pictures", () => {
    expect(hangPictures([], THREE, 1).size).toBe(0);
    expect(hangPictures(ROW, [], 1).size).toBe(0);
  });

  it("gives every frame a picture when there are just as many", () => {
    const hung = hangPictures(ROW.slice(0, 3), THREE, 1);
    expect(hung.size).toBe(3);
    expect(new Set(hung.values()).size).toBe(3);
  });

  it("leaves the other frames empty when there are fewer pictures", () => {
    const hung = hangPictures(ROW, THREE, 1);
    expect(hung.size).toBe(3);
    expect(ROW.filter(({ id }) => !hung.has(id))).toHaveLength(3);
  });

  it("lets the rest wait when there are more pictures than frames", () => {
    const many = Array.from({ length: 10 }, (_, i) => picture(`p${i}`, 1200, 1600));
    const hung = hangPictures(ROW, many, 1);
    expect(hung.size).toBe(6);
    expect(new Set(hung.values()).size).toBe(6);
  });

  it("uses no picture twice", () => {
    for (let seed = 1; seed < 20; seed++) {
      const hung = hangPictures(ROW, THREE, seed);
      expect(new Set(hung.values()).size).toBe(hung.size);
    }
  });

  it("puts an upright picture in an upright frame", () => {
    const frames = [frame("wide", 0, 70, 50), frame("tall", 80, 50, 70)];
    for (let seed = 1; seed < 20; seed++) {
      const hung = hangPictures(frames, [picture("tall", 1200, 1600), picture("wide", 1600, 1200)], seed);
      expect(hung.get("tall")?.id).toBe("tall");
      expect(hung.get("wide")?.id).toBe("wide");
    }
  });

  it("spreads a few pictures over the wall", () => {
    const places = [...hangPictures(ROW, THREE, 1).keys()].map((id) => ROW.findIndex((spot) => spot.id === id));
    for (const place of places) {
      expect(places.filter((other) => Math.abs(other - place) === 1)).toHaveLength(0);
    }
  });

  it("divides the pictures another way on another seed", () => {
    const division = (seed: number) => [...hangPictures(ROW, THREE, seed)].map(([id, { id: on }]) => `${id}:${on}`).sort();
    const divisions = new Set(Array.from({ length: 8 }, (_, seed) => division(seed + 1).join()));
    expect(divisions.size).toBeGreaterThan(1);
  });

  it("gives the same division for the same seed", () => {
    expect([...hangPictures(ROW, THREE, 4)]).toEqual([...hangPictures(ROW, THREE, 4)]);
  });

  it("trades at most one picture for another when a picture joins a full wall", () => {
    const many = Array.from({ length: 11 }, (_, i) => picture(`p${i}`, 1200, 1600));
    for (let seed = 1; seed < 20; seed++) {
      const before = new Set(hangPictures(ROW, many.slice(0, 10), seed).values());
      const after = [...hangPictures(ROW, many, seed).values()];
      expect(after.filter((hung) => !before.has(hung)).length).toBeLessThanOrEqual(1);
    }
  });

  it("keeps most pictures where they are when the wall gains a frame", () => {
    const seeds = Array.from({ length: 100 }, (_, i) => i + 1);
    const stayed = seeds.flatMap((seed) => {
      const after = hangPictures([...ROW, frame("row-6", 270, 40, 50)], THREE, seed);
      return [...hangPictures(ROW, THREE, seed)].filter(([id, picture]) => after.get(id)?.id === picture.id);
    });
    expect(stayed.length).toBeGreaterThan((seeds.length * THREE.length) / 2);
  });
});
