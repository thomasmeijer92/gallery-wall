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
}

const TICK_PX = 5;
const LABEL_PX = { width: 54, height: 30 };

/** A line with its length on it. It stays away when the label does not fit on the line. */
export function Measure({ from, to, cmPerPixel, label = "", hasLevelLabel = false }: MeasureProps) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (length / cmPerPixel < (hasLevelLabel ? LABEL_PX.height : LABEL_PX.width)) return null;
  const isUpright = from.x === to.x;
  const tick = TICK_PX * cmPerPixel;
  const [across, along] = isUpright ? [tick, 0] : [0, tick];
  const ends = [from, to].map(({ x, y }) => `M${x - across} ${y - along}L${x + across} ${y + along}`);
  const middle = `translate(${(from.x + to.x) / 2} ${(from.y + to.y) / 2})`;
  return (
    <g className="measure">
      <path d={`M${from.x} ${from.y}L${to.x} ${to.y}${ends.join("")}`} />
      <text transform={isUpright && !hasLevelLabel ? `${middle} rotate(-90)` : middle}>
        {`${label} ${Math.round(length)} cm`.trim()}
      </text>
    </g>
  );
}
