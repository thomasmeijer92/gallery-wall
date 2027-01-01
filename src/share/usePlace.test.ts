import { describe, expect, it } from "vitest";
import { placeIn } from "./usePlace";

const PLACES = [{ id: "layout" }, { id: "room" }] as const;

describe("the open part of the page in its address", () => {
  it("is found next to other parts", () => {
    expect(placeIn("?view=front&tab=room", "tab", PLACES)).toBe("room");
  });

  it("is nothing when the address holds none, or one that does not exist", () => {
    expect(placeIn("", "tab", PLACES)).toBeNull();
    expect(placeIn("?tab=", "tab", PLACES)).toBeNull();
    expect(placeIn("?tab=attic", "tab", PLACES)).toBeNull();
  });
});
