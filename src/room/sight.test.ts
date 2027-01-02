import { describe, expect, it } from "vitest";
import { FIRST_SIGHT, sightAfter, type RoomNews } from "./sight";

const after = (...news: readonly RoomNews[]) => news.reduce(sightAfter, FIRST_SIGHT);

describe("the picture of the room", () => {
  it("comes with its light", () => {
    expect(FIRST_SIGHT.is).toBe("waiting");
    expect(after("light")).toEqual({ is: "lit", canvas: 0 });
  });

  it("stays away when the light arrives after the graphics card has gone", () => {
    expect(after("card lost", "light").is).toBe("lost");
  });

  it("waits for new light on a new canvas, also when it was lost before its first light", () => {
    expect(after("card lost", "light", "new canvas")).toEqual({ is: "waiting", canvas: 1 });
    expect(after("light", "card lost", "new canvas", "light")).toEqual({ is: "lit", canvas: 1 });
  });
});
