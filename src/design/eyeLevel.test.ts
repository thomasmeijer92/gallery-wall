import { describe, expect, it } from "vitest";
import { eyeLevelFor, middleNote, middleNotes } from "./eyeLevel";

const withoutNumbers = (text: string) => text.replace(/\d/g, "0");

describe("eye level", () => {
  it("is lower in a low room and a little higher in a high one", () => {
    expect([220, 240, 270, 300, 320].map(eyeLevelFor)).toEqual([140, 150, 150, 150, 155]);
  });
});

describe("the note about the middle", () => {
  it("says how the middle of the gallery wall compares to eye level", () => {
    expect(middleNote(120, 270)).toBe("Het midden komt op 120\u00a0cm. Dat is onder ooghoogte, die ligt rond 150\u00a0cm.");
    expect(middleNote(150.4, 270)).toBe("Het midden komt op 150\u00a0cm, op ooghoogte.");
    expect(middleNote(166.5, 270)).toContain("167\u00a0cm. Dat is iets boven ooghoogte");
    expect(middleNote(186, 270)).toContain("Tot 170\u00a0cm kijk je prettiger");
  });

  it("puts the space above the crib first, however high the frames hang", () => {
    for (let middle = 156; middle <= 280; middle++) {
      expect(middleNote(middle, 270)).toContain("De ruimte boven het bedje gaat voor.");
    }
  });

  it("is always one of the texts that it keeps room for", () => {
    for (const ceiling of [210, 240, 270, 320]) {
      const known = new Set(middleNotes(ceiling).map(withoutNumbers));
      const said = new Set<string>();
      for (let middle = 100; middle <= 280; middle++) said.add(withoutNumbers(middleNote(middle, ceiling)));
      expect(known).toEqual(said);
    }
  });
});
