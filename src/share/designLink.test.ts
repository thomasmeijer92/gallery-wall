import { describe, expect, it } from "vitest";
import { EXAMPLE_DESIGN, type Design } from "../design/design";
import { clampDesign } from "../design/limits";
import { decodeDesign, encodeDesign } from "./designLink";

/** A link that holds the example with one part replaced, the way another version of the tool might write it. */
function linkWith(change: (raw: Record<string, unknown>) => void): string {
  const raw: Record<string, unknown> = JSON.parse(JSON.stringify(EXAMPLE_DESIGN));
  change(raw);
  return `1${toLink(JSON.stringify(raw))}`;
}

function roomOf(raw: Record<string, unknown>): Record<string, unknown> {
  const room = raw["room"];
  if (typeof room !== "object" || room === null) throw new TypeError("The example has a room");
  return { ...room };
}

describe("a link with a design in it", () => {
  it("gives back the same design", () => {
    expect(decodeDesign(encodeDesign(EXAMPLE_DESIGN))).toEqual(EXAMPLE_DESIGN);
  });

  it("gives back a design with other choices in it", () => {
    const own: Design = {
      room: {
        wallWidth: 420,
        ceiling: 250,
        depth: 500,
        from: 20,
        to: 400,
        cot: { width: 70, depth: 140, height: 60, mattress: 20 },
        window: { from: 10, width: 90, sill: 100, height: 120 },
      },
      hanging: {
        clearance: 25,
        headroom: { cm: 40, seed: 41 },
        gap: 0,
        rim: 7,
        hook: 9,
        formats: ["10x15", "61x91"],
        owned: { format: "30x40", count: 4 },
        pins: [{ of: "large", count: 3, seed: 12 }],
        seed: 42,
      },
      look: {
        wall: "#ffffff",
        accent: "#000000",
        curtain: "#123456",
        frames: {
          edge: "wavy",
          palette: ["#abcdef"],
          owned: "#654321",
          seed: 9,
        },
      },
    };
    expect(decodeDesign(encodeDesign(own))).toEqual(own);
  });

  it("remembers which locks were opened on this wall, so that the same wall hangs", () => {
    const { hanging } = EXAMPLE_DESIGN;
    const opened: Design = {
      ...EXAMPLE_DESIGN,
      hanging: {
        ...hanging,
        headroom: { cm: 40, seed: 2, openAt: 5, olderThan: ["small", "large"] },
        pins: [{ of: "small", count: 3, seed: 1, openAt: 5 }, { of: "large", count: 2, seed: 4 }],
        seed: 5,
      },
    };
    expect(decodeDesign(encodeDesign(opened))).toEqual(opened);
  });

  it("still works after the button for another layout has counted past the largest measurement", () => {
    const seed = 100001;
    const { hanging, look } = EXAMPLE_DESIGN;
    const far = { ...EXAMPLE_DESIGN, hanging: { ...hanging, seed }, look: { ...look, frames: { ...look.frames, seed } } };
    expect(decodeDesign(encodeDesign(far))).toEqual(far);
  });

  it("still works with more colours than a wall has use for, and keeps the newest", () => {
    const palette = Array.from({ length: 30 }, (_, i) => `#0000${String(i).padStart(2, "0")}`);
    const { look } = EXAMPLE_DESIGN;
    const bright = clampDesign({ ...EXAMPLE_DESIGN, look: { ...look, frames: { ...look.frames, palette } } });
    expect(bright.look.frames.palette).toContain("#000029");
    expect(decodeDesign(encodeDesign(bright))).toEqual(bright);
  });

  it("stays short enough for an address", () => {
    expect(encodeDesign(EXAMPLE_DESIGN).length).toBeLessThan(1000);
  });

  it("holds colours that end up in styles as hex codes only", () => {
    const design = decodeDesign(encodeDesign(EXAMPLE_DESIGN));
    const colours = [design?.look.wall, design?.look.accent, design?.look.curtain, design?.look.frames.owned];
    for (const colour of colours) expect(colour).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe("a link that cannot be trusted", () => {
  it("gives nothing for text that is not a link of this version", () => {
    expect(decodeDesign("")).toBeNull();
    expect(decodeDesign("2abc")).toBeNull();
    expect(decodeDesign("1")).toBeNull();
    expect(decodeDesign("1hello world")).toBeNull();
    expect(decodeDesign(`1${btoa("{]")}`)).toBeNull();
    expect(decodeDesign(`1${btoa("[1, 2, 3]")}`)).toBeNull();
    expect(decodeDesign(`1${btoa("null")}`)).toBeNull();
  });

  it("gives nothing for a link that stops halfway", () => {
    const whole = encodeDesign(EXAMPLE_DESIGN);
    for (const part of [whole.slice(0, 20), whole.slice(0, whole.length - 5), whole.slice(0, whole.length - 1)]) {
      expect(decodeDesign(part)).toBeNull();
    }
  });

  it("gives nothing when a measurement is missing or of another type", () => {
    const withoutCeiling = linkWith((raw) => {
      const room = roomOf(raw);
      delete room["ceiling"];
      raw["room"] = room;
    });
    expect(decodeDesign(withoutCeiling)).toBeNull();
    expect(decodeDesign(linkWith((raw) => (raw["room"] = { ...roomOf(raw), ceiling: undefined })))).toBeNull();
    expect(decodeDesign(linkWith((raw) => (raw["room"] = { ...roomOf(raw), ceiling: "250" })))).toBeNull();
    expect(decodeDesign(linkWith((raw) => (raw["room"] = { ...roomOf(raw), cot: 5 })))).toBeNull();
    expect(decodeDesign(linkWith((raw) => (raw["room"] = [])))).toBeNull();
    expect(decodeDesign(linkWith((raw) => delete raw["look"]))).toBeNull();
  });

  it("gives nothing for a colour that is not a colour", () => {
    expect(decodeDesign(linkWith((raw) => (raw["look"] = { ...EXAMPLE_DESIGN.look, wall: "red" })))).toBeNull();
    expect(
      decodeDesign(linkWith((raw) => (raw["look"] = { ...EXAMPLE_DESIGN.look, wall: "url(evil.png)" }))),
    ).toBeNull();
    expect(decodeDesign(linkWith((raw) => (raw["look"] = { ...EXAMPLE_DESIGN.look, wall: 16 })))).toBeNull();
  });

  it("pulls a huge or a tiny measurement into a room that can exist", () => {
    const huge = decodeDesign(linkWith((raw) => (raw["room"] = { ...roomOf(raw), wallWidth: 99999 })));
    expect(huge?.room.wallWidth).toBe(1200);
    const tiny = decodeDesign(linkWith((raw) => (raw["room"] = { ...roomOf(raw), ceiling: -1e4 })));
    expect(tiny?.room.ceiling).toBe(200);
    expect(decodeDesign(linkWith((raw) => (raw["room"] = { ...roomOf(raw), depth: 1e9 })))).toBeNull();
    expect(decodeDesign(linkWith((raw) => (raw["room"] = { ...roomOf(raw), depth: Number.NaN })))).toBeNull();
  });

  it("leaves out a format or a pin that it does not know", () => {
    const design = decodeDesign(
      linkWith((raw) => {
        raw["hanging"] = {
          ...EXAMPLE_DESIGN.hanging,
          formats: ["30x40", "90x120"],
          pins: [{ of: "giant", count: 2 }],
        };
      }),
    );
    expect(design?.hanging.formats).toEqual(["30x40"]);
    expect(design?.hanging.pins).toEqual([]);
  });

  it("fills in the choices that did not exist yet when the link was made", () => {
    const design = decodeDesign(
      linkWith((raw) => {
        const { headroom: _headroom, hook: _hook, ...older } = EXAMPLE_DESIGN.hanging;
        raw["hanging"] = older;
      }),
    );
    expect(design).toEqual(EXAMPLE_DESIGN);
  });

  it("keeps the numbers of a link from before a number remembered its wall, as if they were set in this one", () => {
    const design = decodeDesign(
      linkWith((raw) => {
        raw["hanging"] = { ...EXAMPLE_DESIGN.hanging, headroom: 40, pins: [{ of: "large", count: 3 }], seed: 8 };
      }),
    );
    expect(design?.hanging.headroom).toEqual({ cm: 40, seed: 8 });
    expect(design?.hanging.pins).toEqual([{ of: "large", count: 3, seed: 8 }]);
  });

  it("falls back to the formats of the tool when it knows none of them", () => {
    const design = decodeDesign(
      linkWith((raw) => (raw["hanging"] = { ...EXAMPLE_DESIGN.hanging, formats: ["90x120"] })),
    );
    expect(design?.hanging.formats.length).toBeGreaterThan(0);
  });

  it("gives nothing for a list that is far too long", () => {
    const many = Array.from({ length: 200 }, () => "#ffffff");
    const frames = { ...EXAMPLE_DESIGN.look.frames, palette: many };
    expect(decodeDesign(linkWith((raw) => (raw["look"] = { ...EXAMPLE_DESIGN.look, frames })))).toBeNull();
    expect(decodeDesign(linkWith((raw) => (raw["hanging"] = { ...EXAMPLE_DESIGN.hanging, formats: many })))).toBeNull();
  });

  it("carries strange unicode without breaking", () => {
    expect(decodeDesign(`1${toLink('{"room":"🪐\\u0000"}')}`)).toBeNull();
    const design = decodeDesign(linkWith((raw) => (raw["look"] = { ...EXAMPLE_DESIGN.look, wall: "#ｆｆｆｆｆｆ" })));
    expect(design).toBeNull();
  });

  it("leaves the prototype of every object alone", () => {
    const link = `1${toLink('{"__proto__":{"polluted":true},"room":{},"hanging":{},"look":{}}')}`;
    expect(decodeDesign(link)).toBeNull();
    expect(Object.hasOwn(Object.prototype, "polluted")).toBe(false);
    expect(decodeDesign(encodeDesign(EXAMPLE_DESIGN))?.room.wallWidth).toBe(380);
  });
});

function toLink(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
