import { describe, expect, it } from "vitest";
import { remember } from "./remember";

describe("remember", () => {
  it("does the work once for the same question, and again when the answer is among the oldest", () => {
    let done = 0;
    const once = remember<number>(2);
    const ask = (question: unknown) => once(question, () => ++done);
    expect([ask({ gap: 5 }), ask({ gap: 6 }), ask({ gap: 5 })]).toEqual([1, 2, 1]);
    expect([ask({ gap: 7 }), ask({ gap: 5 }), ask({ gap: 6 })]).toEqual([3, 1, 4]);
  });
});
