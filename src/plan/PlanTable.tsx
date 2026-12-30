import { centimetres } from "./centimetres";
import type { PlannedFrame } from "./hangingPlan";

interface PlanTableProps {
  readonly frames: readonly PlannedFrame[];
}

interface Column {
  readonly label: string;
  readonly valueOf: (frame: PlannedFrame) => string;
}

const COLUMNS = [
  { label: "Lijst", valueOf: sizeOf },
  { label: "Links", valueOf: ({ left }) => centimetres(left) },
  { label: "Rechts", valueOf: ({ right }) => centimetres(right) },
  { label: "Onderkant", valueOf: ({ bottom }) => centimetres(bottom) },
  { label: "Bovenkant", valueOf: ({ top }) => centimetres(top) },
  { label: "Schroef links", valueOf: ({ screws }) => centimetres(screws[0].x) },
  { label: "Schroef rechts", valueOf: ({ screws }) => centimetres(screws[1].x) },
  { label: "Hoogte schroeven", valueOf: ({ screws }) => centimetres(screws[0].height) },
] as const satisfies readonly Column[];

/** The measurements per frame. On a narrow screen every row becomes a card, so the table never scrolls sideways. */
export function PlanTable({ frames }: PlanTableProps) {
  return (
    <table className="plan-table" role="table">
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader" scope="col">
            Nr
          </th>
          {COLUMNS.map(({ label }) => (
            <th key={label} role="columnheader" scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {frames.map((frame) => (
          <tr key={frame.step} role="row">
            <th className="plan-step" role="rowheader" scope="row">
              {frame.step}
            </th>
            {COLUMNS.map(({ label, valueOf }) => (
              <td key={label} role="cell" data-label={label}>
                {valueOf(frame)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function sizeOf({ format, left, right, bottom, top }: PlannedFrame): string {
  const size = format.replace("x", "×");
  if (top - bottom > right - left) return `${size} staand`;
  if (top - bottom < right - left) return `${size} liggend`;
  return size;
}
