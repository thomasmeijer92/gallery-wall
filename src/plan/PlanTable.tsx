import type { Outfit } from "../look/dress";
import { centimetres } from "./centimetres";
import type { PlannedFrame } from "./hangingPlan";
import { lookName } from "./shoppingList";

interface PlanTableProps {
  readonly frames: readonly PlannedFrame[];
  readonly outfits: ReadonlyMap<string, Outfit>;
}

interface Column {
  readonly label: string;
  readonly valueOf: (frame: PlannedFrame) => string;
}

const COLUMNS = [
  { label: "Links", valueOf: ({ left }) => centimetres(left) },
  { label: "Rechts", valueOf: ({ right }) => centimetres(right) },
  { label: "Onderkant", valueOf: ({ bottom }) => centimetres(bottom) },
  { label: "Bovenkant", valueOf: ({ top }) => centimetres(top) },
  { label: "Schroef links", valueOf: ({ screws }) => centimetres(screws[0].x) },
  { label: "Schroef rechts", valueOf: ({ screws }) => centimetres(screws[1].x) },
  { label: "Hoogte schroeven", valueOf: ({ screws }) => centimetres(screws[0].height) },
] as const satisfies readonly Column[];

/** The measurements per frame. On a narrow screen every row becomes a card, so the table never scrolls sideways. */
export function PlanTable({ frames, outfits }: PlanTableProps) {
  return (
    <table className="plan-table" role="table">
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader" scope="col">
            Nr
          </th>
          <th role="columnheader" scope="col">
            Lijst
          </th>
          {COLUMNS.map(({ label }) => (
            <th key={label} role="columnheader" scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {frames.map((frame) => {
          const outfit = outfits.get(frame.id);
          return (
            <tr key={frame.step} role="row">
              <th className="plan-step" role="rowheader" scope="row">
                {frame.step}
              </th>
              <td role="cell" data-label="Lijst">
                <span>
                  {sizeOf(frame)}
                  {outfit && <span className="plan-look">{lookName(outfit)}</span>}
                </span>
              </td>
              {COLUMNS.map(({ label, valueOf }) => (
                <td key={label} role="cell" data-label={label}>
                  {valueOf(frame)}
                </td>
              ))}
            </tr>
          );
        })}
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
