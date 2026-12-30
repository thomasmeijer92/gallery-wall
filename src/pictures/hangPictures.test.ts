import { describe, expect, it } from "vitest";
import type { PlacedFrame } from "../layout/solve";
import { FIRST_DIVISION, type Division } from "./division";
import { hangPictures, nextDivision } from "./hangPictures";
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

function onSeed(seed: number): Division {
  return { ...FIRST_DIVISION, seed };
}

describe("hangPictures", () => {
  it("hangs nothing without frames or without pictures", () => {
    expect(hangPictures([], THREE, onSeed(1)).size).toBe(0);
    expect(hangPictures(ROW, [], onSeed(1)).size).toBe(0);
  });

  it("gives every frame a picture when there are just as many", () => {
    const hung = hangPictures(ROW.slice(0, 3), THREE, onSeed(1));
    expect(hung.size).toBe(3);
    expect(new Set(hung.values()).size).toBe(3);
  });

  it("leaves the other frames empty when there are fewer pictures", () => {
    const hung = hangPictures(ROW, THREE, onSeed(1));
    expect(hung.size).toBe(3);
    expect(ROW.filter(({ id }) => !hung.has(id))).toHaveLength(3);
  });

  it("lets the rest wait when there are more pictures than frames", () => {
    const many = Array.from({ length: 10 }, (_, i) => picture(`p${i}`, 1200, 1600));
    const hung = hangPictures(ROW, many, onSeed(1));
    expect(hung.size).toBe(6);
    expect(new Set(hung.values()).size).toBe(6);
  });

  it("uses no picture twice", () => {
    for (let seed = 1; seed < 20; seed++) {
      const hung = hangPictures(ROW, THREE, onSeed(seed));
      expect(new Set(hung.values()).size).toBe(hung.size);
    }
  });

  it("puts an upright picture in an upright frame", () => {
    const frames = [frame("wide", 0, 70, 50), frame("tall", 80, 50, 70)];
    for (let seed = 1; seed < 20; seed++) {
      const hung = hangPictures(frames, [picture("tall", 1200, 1600), picture("wide", 1600, 1200)], onSeed(seed));
      expect(hung.get("tall")?.id).toBe("tall");
      expect(hung.get("wide")?.id).toBe("wide");
    }
  });

  it("spreads a few pictures over the wall", () => {
    const places = [...hangPictures(ROW, THREE, onSeed(1)).keys()].map((id) => ROW.findIndex((spot) => spot.id === id));
    for (const place of places) {
      expect(places.filter((other) => Math.abs(other - place) === 1)).toHaveLength(0);
    }
  });

  it("divides the pictures another way on another seed", () => {
    const division = (seed: number) =>
      [...hangPictures(ROW, THREE, onSeed(seed))].map(([id, { id: on }]) => `${id}:${on}`).sort();
    const divisions = new Set(Array.from({ length: 8 }, (_, seed) => division(seed + 1).join()));
    expect(divisions.size).toBeGreaterThan(1);
  });

  it("hangs even a single picture in another frame every time that the visitor asks for it", () => {
    const frames = [frame("fits", 0, 40, 40), frame("tall", 60, 40, 70), frame("wide", 140, 70, 40)];
    const alone = [picture("square", 1500, 1500)];
    let division = FIRST_DIVISION;
    let place = [...hangPictures(frames, alone, division).keys()][0];
    expect(place).toBe("fits");
    for (let press = 0; press < 20; press++) {
      division = nextDivision(frames, alone, division);
      const next = [...hangPictures(frames, alone, division).keys()][0];
      expect(next).not.toBe(place);
      place = next;
    }
  });

  it("changes something on every press, for any number of pictures and frames but one of each", () => {
    const many = Array.from({ length: 9 }, (_, i) => picture(`p${i}`, i % 2 ? 1200 : 1600, 1500));
    for (let size = 1; size <= ROW.length; size++) {
      const frames = ROW.slice(0, size);
      for (let count = size === 1 ? 2 : 1; count <= many.length; count++) {
        const some = many.slice(0, count);
        let division = FIRST_DIVISION;
        for (let press = 0; press < 20; press++) {
          const next = nextDivision(frames, some, division);
          expect(hangPictures(frames, some, next)).not.toEqual(hangPictures(frames, some, division));
          division = next;
        }
      }
    }
  });

  it("gives the same division for the same seed", () => {
    expect([...hangPictures(ROW, THREE, onSeed(4))]).toEqual([...hangPictures(ROW, THREE, onSeed(4))]);
  });

  it("trades at most one picture for another when a picture joins a full wall", () => {
    const many = Array.from({ length: 11 }, (_, i) => picture(`p${i}`, 1200, 1600));
    for (let seed = 1; seed < 20; seed++) {
      const before = new Set(hangPictures(ROW, many.slice(0, 10), onSeed(seed)).values());
      const after = [...hangPictures(ROW, many, onSeed(seed)).values()];
      expect(after.filter((hung) => !before.has(hung)).length).toBeLessThanOrEqual(1);
    }
  });

  it("keeps most pictures where they are when the wall gains a frame", () => {
    const seeds = Array.from({ length: 100 }, (_, i) => i + 1);
    const stayed = seeds.flatMap((seed) => {
      const after = hangPictures([...ROW, frame("row-6", 270, 40, 50)], THREE, onSeed(seed));
      return [...hangPictures(ROW, THREE, onSeed(seed))].filter(([id, picture]) => after.get(id)?.id === picture.id);
    });
    expect(stayed.length).toBeGreaterThan((seeds.length * THREE.length) / 2);
  });
});
