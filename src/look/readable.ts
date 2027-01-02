export const INK = "#0f172b";
const WHITE = "#ffffff";
const BLACK = "#000000";
/** What WCAG asks of small text. White or black reaches it on any colour. */
const LEAST_CONTRAST = 4.5;

/** The colour for small text on a background: the ink of the page where that is readable, or else white or black. */
export function readableOn(background: string): string {
  return [INK, WHITE].find((colour) => contrastOf(colour, background) >= LEAST_CONTRAST) ?? BLACK;
}

/** How far two colours are apart by the WCAG formula, from 1 to 21. */
export function contrastOf(one: string, other: string): number {
  const [lighter = 0, darker = 0] = [luminanceOf(one), luminanceOf(other)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

function luminanceOf(hex: string): number {
  const linear = (from: number) => {
    const share = Number.parseInt(hex.slice(from, from + 2), 16) / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(1) + 0.7152 * linear(3) + 0.0722 * linear(5);
}
