import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FIRST_DIVISION } from "../pictures/division";
import type { Pictures } from "../pictures/usePictures";
import { PictureControls } from "./PictureControls";

function messageFor(unreadable: readonly string[]): string | undefined {
  const pictures: Pictures = {
    pictures: [],
    division: FIRST_DIVISION,
    reading: { done: 0, total: 0 },
    unreadable,
    areKept: true,
    canRestore: false,
    add: vi.fn(),
    remove: vi.fn(),
    restore: vi.fn(),
    divide: vi.fn(),
    forgetUnreadable: vi.fn(),
  };
  const controls = { hanging: 0, betterCount: null, onMatchFrames: vi.fn(), onDivide: vi.fn() };
  const panel = renderToStaticMarkup(<PictureControls pictures={pictures} {...controls} />);
  return /role="alert"><p[^>]*>([^<]*)/.exec(panel)?.[1];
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
