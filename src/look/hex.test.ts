import { describe, expect, it } from "vitest";
import { hexFrom } from "./hex";

describe("reading a colour code", () => {
  it("takes the code with or without a hash, in any case, with spaces around it", () => {
    expect(hexFrom("#2f6db5")).toBe("#2f6db5");
    expect(hexFrom("2F6DB5")).toBe("#2f6db5");
    expect(hexFrom("  #2f6db5 ")).toBe("#2f6db5");
  });

  it("grows a code of three digits to six", () => {
    expect(hexFrom("#ABC")).toBe("#aabbcc");
    expect(hexFrom("fff")).toBe("#ffffff");
  });

  it("gives nothing for what is not a colour code", () => {
    expect(hexFrom("")).toBeNull();
    expect(hexFrom("#ff")).toBeNull();
    expect(hexFrom("#ffff")).toBeNull();
    expect(hexFrom("#12345g")).toBeNull();
    expect(hexFrom("rgb(0, 0, 0)")).toBeNull();
    expect(hexFrom("#2f6db5 #2f6db5")).toBeNull();
    expect(hexFrom("#2f6db\u0035\u0301")).toBeNull();
  });
});
