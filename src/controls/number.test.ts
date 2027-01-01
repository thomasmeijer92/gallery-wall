import { describe, expect, it } from "vitest";
import { readCm } from "./number";

describe("reading centimetres from a field", () => {
  it("takes a whole number, with spaces around it", () => {
    expect(readCm("35")).toBe(35);
    expect(readCm(" 125 ")).toBe(125);
    expect(readCm("0")).toBe(0);
  });

  it("takes a comma as well as a point", () => {
    expect(readCm("35,5")).toBe(35.5);
    expect(readCm("35.5")).toBe(35.5);
  });

  it("takes a measurement with its unit, the way a shop writes it", () => {
    expect(readCm("35 cm")).toBe(35);
    expect(readCm("35,5cm ")).toBe(35.5);
    expect(readCm("35 CM")).toBe(35);
  });

  it("gives nothing while there is no number to read", () => {
    expect(readCm("")).toBeNull();
    expect(readCm("  ")).toBeNull();
    expect(readCm("-")).toBeNull();
    expect(readCm(",")).toBeNull();
    expect(readCm("twee")).toBeNull();
    expect(readCm("cm")).toBeNull();
    expect(readCm("35 mm")).toBeNull();
    expect(readCm("0x10")).toBeNull();
    expect(readCm("1e9")).toBeNull();
    expect(readCm("Infinity")).toBeNull();
  });
});
