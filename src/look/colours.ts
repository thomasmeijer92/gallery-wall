export interface NamedColour {
  readonly hex: string;
  readonly name: string;
}

const LIGHT_WOOD = { hex: "#c39a6b", name: "Licht hout" };
const DARK_WOOD = { hex: "#7d5539", name: "Donker hout" };
const WHITE = { hex: "#fbfaf5", name: "Wit" };
const BLACK = { hex: "#2a2826", name: "Zwart" };
const BLUE = { hex: "#2f6db5", name: "Blauw" };
const LIGHT_BLUE = { hex: "#8fbcdb", name: "Lichtblauw" };
const GREEN = { hex: "#5e9a72", name: "Groen" };
const YELLOW = { hex: "#f2b632", name: "Geel" };
const ORANGE = { hex: "#e8793a", name: "Oranje" };
const RED = { hex: "#d9483b", name: "Rood" };
const PINK = { hex: "#eda9b4", name: "Roze" };
const LILAC = { hex: "#9a7bb8", name: "Lila" };

export const FRAME_COLOURS: readonly NamedColour[] = [
  LIGHT_WOOD,
  DARK_WOOD,
  WHITE,
  BLACK,
  BLUE,
  LIGHT_BLUE,
  GREEN,
  YELLOW,
  ORANGE,
  RED,
  PINK,
  LILAC,
];

export const OWNED_COLOURS: readonly NamedColour[] = [LIGHT_WOOD, DARK_WOOD, WHITE, BLACK];

export function isWood(hex: string): boolean {
  return hex === LIGHT_WOOD.hex || hex === DARK_WOOD.hex;
}

export const PLAIN_WOOD = LIGHT_WOOD.hex;

/** Sets of colours that go well together. The first one is the default. */
export const PALETTES: readonly (readonly string[])[] = [
  [BLUE, RED, YELLOW, LIGHT_WOOD, WHITE],
  [GREEN, YELLOW, LIGHT_WOOD, WHITE],
  [LIGHT_BLUE, PINK, YELLOW, WHITE],
  [ORANGE, LIGHT_BLUE, DARK_WOOD, WHITE],
  [BLUE, LIGHT_BLUE, LIGHT_WOOD, WHITE],
  [RED, PINK, ORANGE, LIGHT_WOOD],
  [GREEN, LIGHT_BLUE, YELLOW, RED, WHITE],
  [LILAC, LIGHT_BLUE, YELLOW, WHITE],
].map((palette) => palette.map(({ hex }) => hex));
