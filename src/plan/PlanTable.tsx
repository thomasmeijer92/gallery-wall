import type { Outfit } from "../look/dress";
import { centimetres } from "./centimetres";
import type { HangingPlan, PlannedFrame } from "./hangingPlan";
import { lookName } from "./shoppingList";

interface PlanTableProps {
  readonly plan: HangingPlan;
  readonly outfits: ReadonlyMap<string, Outfit>;
}

interface Column {
  readonly label: string;
  readonly valueOf: (frame: PlannedFrame, levelLine: number) => number;
}

const COLUMNS = [
  { label: "Breed", valueOf: ({ left, right }) => right - left },
  { label: "Hoog", valueOf: ({ bottom, top }) => top - bottom },
  { label: "Links", valueOf: ({ left }) => left },
  { label: "Onderkant", valueOf: ({ bottom }, levelLine) => bottom - levelLine },
  { label: "Schroef links", valueOf: ({ screws }) => screws[0].x },
  { label: "Schroef rechts", valueOf: ({ screws }) => screws[1].x },
  { label: "Hoogte schroeven", valueOf: ({ screws }, levelLine) => screws[0].height - levelLine },
] as const satisfies readonly Column[];

/**
 * The measurements per frame. Heights count from the level line, because a floor is rarely level itself. On a narrow
 * screen every row becomes a card, so the table never scrolls sideways.
 */
export function PlanTable({ plan: { frames, levelLine }, outfits }: PlanTableProps) {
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
                  {centimetres(valueOf(frame, levelLine))}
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
