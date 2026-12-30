import { insideOf } from "../design/cot";
import type { Cot } from "../design/design";

interface CotFrontProps {
  readonly cot: Cot;
  readonly x: number;
  readonly floor: number;
}

const POST = 4;
const RAIL = 4;
const SLAT = { width: 2, every: 8.5 };

export function CotFront({ cot, x, floor }: CotFrontProps) {
  const top = floor - cot.height;
  const { underside, bottomRail } = insideOf(cot);
  const railTop = floor - bottomRail - RAIL;
  const inside = cot.width - 2 * POST;
  const slats = Math.max(1, Math.round(inside / SLAT.every) - 1);
  return (
    <g className="cot" transform={`translate(${x} 0)`}>
      <rect className="mattress" x={POST} y={floor - cot.mattress} width={inside} height={cot.mattress - underside} />
      {Array.from({ length: slats }, (_, i) => (
        <rect
          key={i}
          className="slat"
          x={POST + (inside * (i + 1)) / (slats + 1) - SLAT.width / 2}
          y={top + RAIL}
          width={SLAT.width}
          height={railTop - top - RAIL}
        />
      ))}
      <rect x={0} y={top} width={cot.width} height={RAIL} rx={1} />
      <rect x={POST} y={railTop} width={inside} height={RAIL} />
      <rect x={0} y={top} width={POST} height={cot.height} rx={1} />
      <rect x={cot.width - POST} y={top} width={POST} height={cot.height} rx={1} />
    </g>
  );
}
