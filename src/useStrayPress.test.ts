import { expect, it } from "vitest";
import { isStray } from "./useStrayPress";

/** A part of the page that is still there or not, inside a list or not. */
const part = ({ isGone = false, isInList = false }) =>
  ({
    getClientRects: () => (isGone ? [] : [{}]),
    closest: () => (isInList ? {} : null),
  }) as unknown as Element;

const PLACE = { x: 100, y: 200 };
const first = { on: part({ isGone: true }), ...PLACE, at: 1000 };
const second = { on: part({}), ...PLACE, at: 1300 };

it("skips the second press of a double click when the first took its button away", () => {
  expect(isStray(first, second)).toBe(true);
  expect(isStray({ ...first, on: part({ isGone: true, isInList: true }) }, second)).toBe(true);
});

it("counts a press on a button that stayed, a later press, and a press somewhere else", () => {
  expect(isStray({ ...first, on: part({}) }, second)).toBe(false);
  expect(isStray(first, { ...second, at: 1600 })).toBe(false);
  expect(isStray(first, { ...second, x: 200 })).toBe(false);
});

it("counts every press in a list that closes up", () => {
  const removed = { ...first, on: part({ isGone: true, isInList: true }) };
  expect(isStray(removed, { ...second, on: part({ isInList: true }) })).toBe(false);
});
