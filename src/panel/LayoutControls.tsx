import type { ReactElement, ReactNode } from "react";
import { LockButton } from "../controls/LockButton";
import { PillSlider } from "../controls/PillSlider";
import { scaleOf } from "../controls/scale";
import type { OneOrMany } from "../controls/unit";
import { withUnit } from "../design/centimetres";
import { undersideOf, type Design, type Hanging, type SettledDesign, type Wishes } from "../design/design";
import { middleNote, middleNotes } from "../design/eyeLevel";
import { limitOf } from "../design/limits";
import { reachNote, reachNotes } from "../design/reach";
import { headroomOf } from "../layout/headroom";
import {
  headroomOnItsWay,
  pinsInForce,
  setCount,
  setHeadroom,
  toggleCount,
  toggleHeadroom,
  type WallWishes,
} from "../layout/pins";
import { countOf, isLocked, type Counted, type Layout, type Pin, type PinnedLength } from "../layout/solve";
import { SteadyNote } from "./SteadyNote";

interface LayoutControlsProps {
  readonly design: SettledDesign;
  /** The design that the layout belongs to. It stays behind while the next layout is on its way. */
  readonly shown: Design;
  readonly layout: Layout | null;
  readonly onChange: (change: Partial<Wishes["hanging"]>) => void;
}

const COUNTS = [
  { of: "total", label: "Aantal lijsten", unit: ["lijst", "lijsten"] },
  { of: "small", label: "Kleine lijsten", unit: ["klein", "klein"] },
  { of: "medium", label: "Middelgrote lijsten", unit: ["middel", "middel"] },
  { of: "large", label: "Grote lijsten", unit: ["groot", "groot"] },
] as const satisfies readonly { of: Counted; label: string; unit: OneOrMany }[];

const COUNT_NOTES = {
  others: "Zet een aantal vast en de rest past zich aan.",
  only: "Met deze keuzes past er maar één indeling.",
  none: "Met deze keuzes past er geen indeling.",
} as const;

/** Stands in while nothing fits, so that every slider stays in place under the finger that looks for a layout. */
const BARE_WALL: Layout = {
  width: 0,
  height: 0,
  frames: [],
  mix: { small: 0, medium: 0, large: 0 },
  gaps: { min: 0, max: 0 },
  pins: [],
  heights: [],
  hasOthers: false,
  counts: { total: [0], small: [0], medium: [0], large: [0] },
};

export function LayoutControls({ design, shown, layout: fitting, onChange }: LayoutControlsProps) {
  const layout = fitting ?? BARE_WALL;
  const { room, hanging } = design;
  const { ceiling } = shown.room;
  const hangsFrom = undersideOf(shown.room, shown.hanging);
  return (
    <>
      <CountGroup note={<SteadyNote roomFor={Object.values(COUNT_NOTES)}>{countNote(layout)}</SteadyNote>}>
        {COUNTS.map(({ of, label, unit }) => (
          <CountSlider
            key={of}
            of={of}
            label={label}
            unit={unit}
            layout={layout}
            hanging={hanging}
            asked={shown.hanging.pins}
            onChange={onChange}
          />
        ))}
      </CountGroup>
      <div className="control-group">
        <PillSlider
          label="Ruimte tussen de lijsten"
          value={hanging.gap}
          scale={limitOf(design, "gap")}
          unit="cm"
          onChange={(value) => onChange({ gap: value })}
          note={<SteadyNote roomFor={GAP_NOTES}>{gapNote(layout)}</SteadyNote>}
        />
        <PillSlider
          label="Ruimte boven het bedje"
          value={hanging.clearance}
          scale={limitOf(design, "clearance")}
          unit="cm"
          onChange={(value) => onChange({ clearance: value })}
          note={
            <SteadyNote roomFor={reachNotes(room.cot.mattress)}>
              {reachNote(undersideOf(room, hanging), room.cot.mattress)}
            </SteadyNote>
          }
        />
        <HeadroomSlider
          layout={layout}
          spaceAbove={ceiling - hangsFrom}
          hanging={hanging}
          asked={shown.hanging.headroom}
          onChange={onChange}
          note={
            <SteadyNote roomFor={middleNotes(ceiling)}>
              {fitting ? middleNote(hangsFrom + layout.height / 2, ceiling) : "Er hangt nu niets."}
            </SteadyNote>
          }
        />
      </div>
    </>
  );
}

function countNote({ frames, hasOthers }: Layout): (typeof COUNT_NOTES)[keyof typeof COUNT_NOTES] {
  if (frames.length === 0) return COUNT_NOTES.none;
  return hasOthers ? COUNT_NOTES.others : COUNT_NOTES.only;
}

/** The gaps in a block give a little, or the outside edges would not run straight. */
function gapNote({ frames, gaps }: Pick<Layout, "frames" | "gaps">): string {
  return frames.length > 1 ? spaceNote(gaps) : "Dit geldt pas vanaf twee lijsten.";
}

function spaceNote(gaps: Layout["gaps"]): string {
  const [least, most] = [Math.round(gaps.min), Math.round(gaps.max)];
  if (most === 0) return "De lijsten hangen strak tegen elkaar. Hier en daar zit er hooguit een halve centimeter tussen.";
  const space = least === most ? `ongeveer ${withUnit(most)}` : `${least} tot ${withUnit(most)}`;
  return `Tussen de lijsten zit ${space}, zodat de buitenranden recht lopen.`;
}

const GAP_NOTES = [
  { min: 0, max: 0 },
  { min: 10, max: 10 },
  { min: 10, max: 15 },
].map(spaceNote);

interface CountGroupProps {
  readonly children: ReactNode;
  readonly note: ReactElement;
}

function CountGroup({ children, note }: CountGroupProps) {
  return (
    <div className="control-group">
      {children}
      {note}
    </div>
  );
}

interface CountSliderProps {
  readonly of: Counted;
  readonly label: string;
  readonly unit: OneOrMany;
  readonly layout: Layout;
  /** Its pins are everything that the user has set, also what had to give way to a newer choice. */
  readonly hanging: Hanging;
  /** The pins that the layout was made for. */
  readonly asked: readonly Pin[];
  readonly onChange: (wishes: WallWishes) => void;
}

function CountSlider({ of, label, unit, layout, hanging, asked, onChange }: CountSliderProps) {
  const inForce = pinsInForce(hanging.pins, asked, layout.pins);
  const own = inForce.find((pin) => pin.of === of && isLocked(pin));
  const value = own?.count ?? countOf(layout.mix, of);
  const pinAt = (count: number): Pin => ({ of, count, seed: hanging.seed });
  return (
    <PillSlider
      label={label}
      value={value}
      scale={scaleOf(layout.counts[of])}
      unit={unit}
      onChange={(count) => onChange(setCount(hanging, inForce, pinAt(count)))}
    >
      {layout.frames.length > 0 && (
        <LockButton
          subject={label}
          isLocked={own !== undefined}
          onToggle={() => onChange(toggleCount(hanging, inForce, pinAt(value)))}
        />
      )}
    </PillSlider>
  );
}

interface HeadroomSliderProps {
  readonly layout: Layout;
  /** From the underside of the gallery wall to the ceiling. */
  readonly spaceAbove: number;
  readonly hanging: Hanging;
  /** The space that the layout was made for. */
  readonly asked: PinnedLength | null;
  readonly onChange: (wishes: WallWishes) => void;
  readonly note: ReactElement;
}

function HeadroomSlider({ layout, spaceAbove, hanging, asked, onChange, note }: HeadroomSliderProps) {
  const { headroom, seed } = hanging;
  const { space, stops } = headroomOf(layout, spaceAbove, headroomOnItsWay(headroom, asked));
  return (
    <PillSlider
      label="Ruimte tot het plafond"
      value={space}
      scale={scaleOf(stops)}
      unit="cm"
      onChange={(cm) => onChange(setHeadroom(hanging, { cm, seed }))}
      note={note}
    >
      {layout.frames.length > 0 && (
        <LockButton
          subject="Ruimte tot het plafond"
          isLocked={headroom !== null && isLocked(headroom)}
          onToggle={() => onChange(toggleHeadroom(hanging, { cm: space, seed }))}
        />
      )}
    </PillSlider>
  );
}
