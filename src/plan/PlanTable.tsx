import { centimetres, withUnit } from "../design/centimetres";
import { nameOf } from "../layout/formats";
import type { Outfit } from "../look/dress";
import type { HangingPlan, PlannedFrame } from "./hangingPlan";
import { lookName } from "./shoppingList";

interface TableProps {
  readonly plan: HangingPlan;
  readonly outfits: ReadonlyMap<string, Outfit>;
}

interface PlanTableProps extends TableProps {
  readonly hook: number;
}

type Kind = "size" | "place" | "screwAcross" | "screwDown";

interface Column {
  readonly label: string;
  readonly kind: Kind;
  readonly valueOf: (frame: PlannedFrame, levelLine: number) => number;
}

const COLUMNS = [
  { label: "Breed", kind: "size", valueOf: ({ left, right }) => right - left },
  { label: "Hoog", kind: "size", valueOf: ({ bottom, top }) => top - bottom },
  { label: "Links", kind: "place", valueOf: ({ left }) => left },
  { label: "Onderkant", kind: "place", valueOf: ({ bottom }, levelLine) => bottom - levelLine },
  { label: "Schroef links", kind: "screwAcross", valueOf: ({ screws }) => screws[0].x },
  { label: "Schroef rechts", kind: "screwAcross", valueOf: ({ screws }) => screws[1].x },
  { label: "Schroefhoogte", kind: "screwDown", valueOf: ({ screws }, levelLine) => screws[0].height - levelLine },
] as const satisfies readonly Column[];

function explain(hook: number): string {
  const explanations: Readonly<Record<Kind, string>> = {
    size: "Breed en hoog zijn de buitenmaten van de lijst.",
    place: "Meet naar rechts vanaf de linkerhoek van de muur en omhoog vanaf de streep.",
    screwAcross: "De schroefmaten gaan uit van twee haakjes per lijst, op een kwart en driekwart van de breedte",
    screwDown: `en ${withUnit(hook)} onder de bovenkant.`,
  };
  const explained = new Set(COLUMNS.map(({ kind }) => explanations[kind]));
  return [...explained, "Alle maten zijn in centimeters."].join(" ");
}

export function PlanTable({ hook, ...table }: PlanTableProps) {
  return (
    <>
      <p className="note">{explain(hook)}</p>
      <Table {...table} />
    </>
  );
}

/**
 * The measurements per frame. Heights count from the level line, because a floor is rarely level itself. On a narrow
 * screen every row becomes a card, so the table never scrolls sideways.
 */
function Table({ plan: { frames, levelLine }, outfits }: TableProps) {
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
              <td className="plan-kind" role="cell">
                {sizeOf(frame)}
                {outfit && <span className="plan-look">{lookName(outfit)}</span>}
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
  const size = nameOf(format);
  if (top - bottom > right - left) return `${size} staand`;
  if (top - bottom < right - left) return `${size} liggend`;
  return size;
}
