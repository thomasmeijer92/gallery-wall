import { describe, expect, it } from "vitest";
import { DEFAULT_FORMATS, fixedFormat, switchFormat, type FormatId } from "./formats";

const none = { format: "50x70", count: 0 } as const;

describe("the sizes to choose from", () => {
  it("take each other's place in one fixed order", () => {
    const without = switchFormat(DEFAULT_FORMATS, "30x40", null);
    expect(without).not.toContain("30x40");
    expect(switchFormat(without, "30x40", null)).toEqual(DEFAULT_FORMATS);
  });

  it("can all be switched off but one", () => {
    let formats = DEFAULT_FORMATS;
    for (const format of DEFAULT_FORMATS.slice(1)) {
      expect(fixedFormat(formats, none)).toBeNull();
      formats = switchFormat(formats, format, null);
    }
    expect(formats).toEqual(["13x18"]);
    expect(fixedFormat(formats, none)).toBe("13x18");
  });

  it.each(["10x15", "13x18", "21x30"] as const)("can all go when %s takes part anyway, because the user has it", (format) => {
    const owned = { format, count: 1 };
    let formats: readonly FormatId[] = DEFAULT_FORMATS.filter((other) => other !== format);
    for (const other of formats) formats = switchFormat(formats, other, fixedFormat(formats, owned));
    expect(formats).toEqual([format]);
    expect(fixedFormat(formats, owned)).toBe(format);
  });

  it("hold no large size on, because one large frame looks good on its own", () => {
    expect(fixedFormat(DEFAULT_FORMATS, { format: "50x70", count: 2 })).toBeNull();
  });
});
