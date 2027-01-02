export type RoomNews = "light" | "card lost" | "new canvas";

interface Sight {
  readonly is: "waiting" | "lit" | "lost";
  readonly canvas: number;
}

export const FIRST_SIGHT: Sight = { is: "waiting", canvas: 0 };

export function sightAfter(sight: Sight, news: RoomNews): Sight {
  switch (news) {
    case "light":
      return sight.is === "waiting" ? { ...sight, is: "lit" } : sight;
    case "card lost":
      return { ...sight, is: "lost" };
    case "new canvas":
      return { is: "waiting", canvas: sight.canvas + 1 };
  }
}
