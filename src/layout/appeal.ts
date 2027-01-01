import { countFrames, type Mix } from "./blocks";
import { FORMATS } from "./formats";
import type { FrameSpot, Placement } from "./place";
import type { Random } from "./random";

export interface Wall {
  readonly maxWidth: number;
  readonly maxHeight: number;
  readonly gap: number;
}

/** What one seed likes. It makes "another layout" look like a new idea instead of a small shuffle. */
export interface Taste {
  readonly small: number;
  readonly landscape: number;
  readonly density: number;
}

const AREA_PER_FRAME = 2200;
const TYPICAL_AREA = { small: 620, medium: 2200, large: 4400 } as const;

export function tasteFrom(random: Random): Taste {
  const between = (min: number, max: number) => min + random.next() * (max - min);
  return { small: between(0.36, 0.52), landscape: between(0.3, 0.6), density: between(0.85, 1.2) };
}

/** Lower is better. Judges a mix before it is laid out: varied, and enough to fill the wall. */
export function mixCost(mix: Mix, wall: Wall, taste: Taste, totalIsFree: boolean): number {
  const total = countFrames(mix);
  const wallArea = wall.maxWidth * wall.maxHeight;
  const area = mix.small * TYPICAL_AREA.small + mix.medium * TYPICAL_AREA.medium + mix.large * TYPICAL_AREA.large;
  const fill = area / wallArea;
  const wantedTotal = (wallArea / AREA_PER_FRAME) * taste.density;
  return (
    Math.abs(mix.small / total - taste.small) * 5 +
    Math.abs(mix.medium / total - (0.88 - taste.small)) * 5 +
    Math.max(0, 0.95 - fill) * 5 +
    Math.max(0, fill - 1) * 9 +
    (totalIsFree ? (Math.abs(total - wantedTotal) / wantedTotal) * 6 : 0)
  );
}

/** Higher is better. Judges a finished layout by eye-level rules: even gaps, variety, balance, no long seams. */
export function appeal({ spots, gaps, seams, width, height }: Placement, wall: Wall, taste: Taste): number {
  const kinds = new Set(spots.map((spot) => spot.format)).size;
  const unevenness = gaps.reduce((worst, gap) => Math.max(worst, Math.abs(gap - wall.gap)), 0);
  const seamLoad = seams.reduce((sum, seam) => sum + (seam / wall.maxHeight) ** 2, 0);
  const landscape = spots.filter((spot) => spot.width > spot.height).length / spots.length;
  const lookalikes = neighbours(spots, wall.gap).filter(([a, b]) => looksLike(a, b)).length;
  return (
    kinds * 2 -
    unevenness * (8 + 24 / (wall.gap + 2)) -
    lookalikes * 1.1 -
    seamLoad * 0.45 -
    Math.abs(centreOfMass(spots) - width / 2) / width * 40 -
    Math.abs(landscape - taste.landscape) * 4 +
    (height / wall.maxHeight) * 2 +
    (width / wall.maxWidth) * 2
  );
}

function centreOfMass(spots: readonly FrameSpot[]): number {
  let area = 0;
  let moment = 0;
  for (const { x, width, height } of spots) {
    area += width * height;
    moment += width * height * (x + width / 2);
  }
  return moment / area;
}

function neighbours(spots: readonly FrameSpot[], gap: number): [FrameSpot, FrameSpot][] {
  const reach = gap + 3.5;
  return spots.flatMap((a, i) =>
    spots.slice(i + 1).flatMap((b): [FrameSpot, FrameSpot][] => {
      const apartX = Math.max(a.x - b.x - b.width, b.x - a.x - a.width);
      const apartY = Math.max(a.y - b.y - b.height, b.y - a.y - a.height);
      const touching = (apartX < 0 && apartY < reach) || (apartY < 0 && apartX < reach);
      return touching ? [[a, b]] : [];
    }),
  );
}

function looksLike(a: FrameSpot, b: FrameSpot): boolean {
  return a.format === b.format && (FORMATS[a.format].short === FORMATS[a.format].long || a.width > a.height === b.width > b.height);
}
