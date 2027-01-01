import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FIRST_DIVISION } from "../pictures/division";
import type { Picture } from "../pictures/picture";
import type { Pictures } from "../pictures/usePictures";
import { PictureControls } from "./PictureControls";

const NO_PICTURES: Pictures = {
  pictures: [],
  expectedCount: 0,
  division: FIRST_DIVISION,
  reading: { done: 0, total: 0 },
  unreadable: [],
  areKept: true,
  canRestore: false,
  add: vi.fn(),
  remove: vi.fn(),
  restore: vi.fn(),
  divide: vi.fn(),
  forgetUnreadable: vi.fn(),
};

function panelWith(changes: Partial<Pictures>): string {
  const controls = { hanging: 0, match: null, onMatchFrames: vi.fn(), onDivide: vi.fn() };
  return renderToStaticMarkup(<PictureControls pictures={{ ...NO_PICTURES, ...changes }} {...controls} />);
}

function messageFor(unreadable: readonly string[]): string | undefined {
  return /role="alert"><p[^>]*>([^<]*)/.exec(panelWith({ unreadable }))?.[1];
}

describe("the message about photos that the browser cannot open", () => {
  it("names up to 3 of them", () => {
    expect(messageFor([])).toBeUndefined();
    expect(messageFor(["1.heic"])).toContain("kan 1.heic niet openen");
    expect(messageFor(["1.heic", "2.heic", "3.heic"])).toContain("niet openen: 1.heic, 2.heic, 3.heic. Probeer");
  });

  it("counts the rest of a whole folder", () => {
    const names = Array.from({ length: 40 }, (_, index) => `${index + 1}.heic`);
    expect(messageFor(names)).toContain("niet openen: 1.heic, 2.heic, 3.heic en nog 37. Probeer");
  });
});

describe("photos that are still being read", () => {
  const PHOTO: Picture = {
    id: "1",
    name: "strand.jpg",
    url: "blob:1",
    blob: new Blob(),
    width: 3,
    height: 2,
    focus: { x: 0.5, y: 0.5 },
    addedAt: 1,
  };
  const READING = { done: 1, total: 4 };

  it("have their place from the start", () => {
    const places = (panel: string) => panel.match(/class="thumb"/g);
    expect(places(panelWith({ reading: READING, expectedCount: 4 }))).toHaveLength(4);
    expect(places(panelWith({ pictures: [PHOTO], reading: READING, expectedCount: 5 }))).toHaveLength(5);
  });

  it("cannot be swapped or removed yet", () => {
    const grayButtons = (panel: string) => panel.match(/<button[^>]*aria-disabled="true"/g);
    expect(grayButtons(panelWith({ reading: READING, expectedCount: 4 }))).toHaveLength(2);
    expect(grayButtons(panelWith({ pictures: [PHOTO], reading: READING, expectedCount: 5 }))).toBeNull();
  });
});
