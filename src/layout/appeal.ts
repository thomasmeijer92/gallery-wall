import { countFrames, type Mix } from "./blocks";
import { FORMATS } from "./formats";
import type { FrameSpot, Placement } from "./place";

export interface Wall {
  readonly maxWidth: number;
  readonly maxHeight: number;
  readonly idealHeight: number;
  readonly gap: number;
}

const AREA_PER_FRAME = 2200;
const TYPICAL_AREA = { small: 620, medium: 2200, large: 4400 } as const;
const SHARE = { small: 0.44, medium: 0.44 } as const;
const SHARE_WEIGHT = 40;
const HEIGHT_WEIGHT = 20;

/** Lower is better. Judges a mix at one height before it is laid out: varied, enough to fill the wall, near the ideal height. */
export function mixCost(mix: Mix, height: number, wall: Wall, totalIsFree: boolean): number {
  const total = countFrames(mix);
  const space = wall.maxWidth * height;
  const area = mix.small * TYPICAL_AREA.small + mix.medium * TYPICAL_AREA.medium + mix.large * TYPICAL_AREA.large;
  const fill = area / space;
  const wantedTotal = space / AREA_PER_FRAME;
  return (
    ((mix.small / total - SHARE.small) ** 2 + (mix.medium / total - SHARE.medium) ** 2) * SHARE_WEIGHT +
    Math.max(0, 0.95 - fill) * 5 +
    Math.max(0, fill - 1) * 9 +
    (totalIsFree ? (Math.abs(total - wantedTotal) / wantedTotal) * 6 : 0) +
    (Math.abs(height - wall.idealHeight) / wall.idealHeight) * HEIGHT_WEIGHT
  );
}

/** Higher is better. Judges a finished layout the way an eye does: even gaps, variety, balance, no long seams. */
export function appeal({ spots, gaps, seams, width }: Placement, wall: Wall, landscapeShare: number): number {
  const kinds = new Set(spots.map((spot) => spot.format)).size;
  const unevenness = gaps.reduce((worst, gap) => Math.max(worst, Math.abs(gap - wall.gap)), 0);
  const seamLoad = seams.reduce((sum, seam) => sum + (seam / wall.idealHeight) ** 2, 0);
  const landscape = spots.filter((spot) => spot.width > spot.height).length / spots.length;
  const lookalikes = neighbours(spots, wall.gap).filter(([a, b]) => looksLike(a, b)).length;
  return (
    kinds * 2 -
    unevenness * (8 + 24 / (wall.gap + 2)) -
    lookalikes * 1.1 -
    seamLoad * 0.45 -
    Math.abs(centreOfMass(spots) - width / 2) / width * 40 -
    Math.abs(landscape - landscapeShare) * 4 +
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
