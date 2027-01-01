interface Point {
  readonly x: number;
  readonly y: number;
}

interface MeasureProps {
  readonly from: Point;
  readonly to: Point;
  readonly cmPerPixel: number;
  /** Goes before the number, for a line that does not explain itself. */
  readonly label?: string;
  /** Keeps the label level on an upright line, so it also fits on a short one. */
  readonly hasLevelLabel?: boolean;
  /** The part of the line that comes before the label, from 0 to 1. */
  readonly labelAt?: number;
}

export const TICK_PX = 5;
export const LABEL_PX = { width: 54, height: 30, widthWithWords: 126 };

/** A line with its length on it. It stays away when the label does not fit on the line. */
export function Measure({ from, to, cmPerPixel, label = "", hasLevelLabel = false, labelAt = 0.5 }: MeasureProps) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const labelPx = label ? LABEL_PX.widthWithWords : LABEL_PX.width;
  if (length / cmPerPixel < (hasLevelLabel ? LABEL_PX.height : labelPx)) return null;
  const isUpright = from.x === to.x;
  const tick = TICK_PX * cmPerPixel;
  const [across, along] = isUpright ? [tick, 0] : [0, tick];
  const ends = [from, to].map(({ x, y }) => `M${x - across} ${y - along}L${x + across} ${y + along}`);
  const place = `translate(${from.x + (to.x - from.x) * labelAt} ${from.y + (to.y - from.y) * labelAt})`;
  return (
    <g className="measure">
      <path d={`M${from.x} ${from.y}L${to.x} ${to.y}${ends.join("")}`} />
      <text transform={isUpright && !hasLevelLabel ? `${place} rotate(-90)` : place}>
        {`${label} ${Math.round(length)} cm`.trim()}
      </text>
    </g>
  );
}
