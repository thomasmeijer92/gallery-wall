import { describe, expect, it } from "vitest";
import { reachNote, reachNotes } from "./reach";

const withoutNumbers = (text: string) => text.replace(/\d/g, "0");

describe("the note about reach", () => {
  it("is always one of the texts that it keeps room for", () => {
    for (const mattress of [10, 30, 55]) {
      const known = new Set(reachNotes(mattress).map(withoutNumbers));
      const said = new Set<string>();
      for (let underside = 100; underside <= 220; underside++) said.add(withoutNumbers(reachNote(underside, mattress)));
      expect(known).toEqual(said);
    }
  });
});
