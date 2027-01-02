import { describe, expect, it } from "vitest";
import { oncePerOrder, remember } from "./remember";

describe("remember", () => {
  it("does the work once for the same question, and again when the answer is among the oldest", () => {
    let done = 0;
    const once = remember<number>(2);
    const ask = (question: unknown) => once(question, () => ++done);
    expect([ask({ gap: 5 }), ask({ gap: 6 }), ask({ gap: 5 })]).toEqual([1, 2, 1]);
    expect([ask({ gap: 7 }), ask({ gap: 5 }), ask({ gap: 6 })]).toEqual([3, 1, 4]);
  });
});

describe("oncePerOrder", () => {
  it("does the work once for the same things in the same order, and again for any other list", () => {
    let done = 0;
    const count = oncePerOrder<object, number>(() => ++done);
    const [a, b] = [{}, {}];
    expect([count([a, b]), count([b, a]), count([a]), count([a, b, a])]).toEqual([1, 2, 3, 4]);
    expect([count([a, b]), count([b, a]), count([a]), count([a, b, a])]).toEqual([1, 2, 3, 4]);
  });
});
