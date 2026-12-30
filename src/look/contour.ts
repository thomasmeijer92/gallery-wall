export type EdgeStyle = "straight" | "wavy" | "ribbed";

interface Point {
  readonly x: number;
  readonly y: number;
}

interface Relief {
  /** Distance between two crests, in centimetres. Stretched a little so that every corner is a crest. */
  readonly ripple: number;
  readonly depth: number;
  /** Height of the relief between 0 (valley) and 1 (crest) after a number of ripples. */
  readonly rise: (ripples: number) => number;
}

const RELIEF: Record<Exclude<EdgeStyle, "straight">, Relief> = {
  wavy: { ripple: 7.6, depth: 1.6, rise: (ripples) => (1 + Math.cos(2 * Math.PI * ripples)) / 2 },
  ribbed: { ripple: 4.8, depth: 1.4, rise: (ripples) => Math.abs(Math.cos(Math.PI * ripples)) },
};

/** How much of the frame you see from the front, measured from its outer edge inwards. */
export const FACE_WIDTH: Record<EdgeStyle, number> = { straight: 2, wavy: 2.9, ribbed: 2.7 };

/** How far the valleys of an edge lie behind its crests. */
export function reliefOf(edge: EdgeStyle): number {
  return edge === "straight" ? 0 : RELIEF[edge].depth;
}

const CORNER_RADIUS = 3.4;
const STEPS_PER_RIPPLE = 14;

/** Walks clockwise around the outside of a frame. The crests touch the given width and height. */
export function contour(width: number, height: number, edge: EdgeStyle): readonly Point[] {
  if (edge === "straight") {
    return [
      { x: 0, y: 0 },
      { x: width, y: 0 },
      { x: width, y: height },
      { x: 0, y: height },
    ];
  }
  const { ripple, depth, rise } = RELIEF[edge];
  const outline = roundedRectangle(width, height, CORNER_RADIUS);
  return outline.sides.flatMap(({ start, length }) => {
    const ripples = Math.max(1, Math.round(length / ripple));
    const steps = ripples * STEPS_PER_RIPPLE;
    return Array.from({ length: steps }, (_, step) => {
      const share = step / steps;
      const { x, y, outward } = outline.at(start + share * length);
      const inset = depth * (1 - rise(share * ripples));
      return { x: x - outward.x * inset, y: y - outward.y * inset };
    });
  });
}

export function toPath(points: readonly Point[]): string {
  return `M${points.map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`;
}

interface OutlineSpot extends Point {
  readonly outward: Point;
}

interface Outline {
  /** Each side runs from the middle of one corner to the middle of the next. */
  readonly sides: readonly { readonly start: number; readonly length: number }[];
  readonly at: (distance: number) => OutlineSpot;
}

const QUARTER_TURN = Math.PI / 2;

/** Distances run clockwise from the end of the top left corner. */
function roundedRectangle(width: number, height: number, radius: number): Outline {
  const corner = radius * QUARTER_TURN;
  const flats = [
    { x: radius, y: 0, length: width - 2 * radius },
    { x: width, y: radius, length: height - 2 * radius },
    { x: width - radius, y: height, length: width - 2 * radius },
    { x: 0, y: height - radius, length: height - 2 * radius },
  ];
  const starts = flats.map((_, i) => flats.slice(0, i).reduce((sum, flat) => sum + flat.length + corner, 0));
  const around = flats.reduce((sum, flat) => sum + flat.length + corner, 0);

  function at(distance: number): OutlineSpot {
    let left = (distance + around) % around;
    for (const [i, flat] of flats.entries()) {
      const heading = i * QUARTER_TURN;
      const outward = outwardOf(heading);
      const straight = Math.min(left, flat.length);
      const spot = { x: flat.x + Math.cos(heading) * straight, y: flat.y + Math.sin(heading) * straight };
      if (left <= flat.length) return { ...spot, outward };
      left -= flat.length;
      if (left <= corner) {
        const turned = outwardOf(heading + left / radius);
        return {
          x: spot.x + (turned.x - outward.x) * radius,
          y: spot.y + (turned.y - outward.y) * radius,
          outward: turned,
        };
      }
      left -= corner;
    }
    return at(0);
  }

  return { sides: flats.map(({ length }, i) => ({ start: (starts[i] ?? 0) - corner / 2, length: length + corner })), at };
}

function outwardOf(heading: number): Point {
  return { x: Math.sin(heading), y: -Math.cos(heading) };
}
