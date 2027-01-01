import { LockButton } from "../controls/LockButton";
import { PillSlider } from "../controls/PillSlider";
import { scaleOf } from "../controls/scale";
import type { Unit } from "../controls/unit";
import { withUnit } from "../design/centimetres";
import { undersideOf, type Design, type Hanging } from "../design/design";
import { middleNote, middleNotes } from "../design/eyeLevel";
import { limitOf } from "../design/limits";
import { reachNote, reachNotes } from "../design/reach";
import { headroomOf } from "../layout/headroom";
import { pinsInForce, setCount, setHeadroom, toggleCount, toggleHeadroom, type Wishes } from "../layout/pins";
import { countOf, isLocked, type Counted, type Layout, type Pin } from "../layout/solve";
import { SteadyNote } from "./SteadyNote";

interface LayoutControlsProps {
  readonly design: Design;
  /** The design that the layout belongs to. It stays behind while the next layout is on its way. */
  readonly shown: Design;
  readonly layout: Layout | null;
  readonly onChange: (change: Partial<Hanging>) => void;
}

const COUNTS = [
  { of: "total", label: "Aantal lijsten", unit: ["lijst", "lijsten"] },
  { of: "small", label: "Kleine lijsten", unit: "klein" },
  { of: "medium", label: "Middelgrote lijsten", unit: "middel" },
  { of: "large", label: "Grote lijsten", unit: "groot" },
] as const satisfies readonly { of: Counted; label: string; unit: Unit }[];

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
      <div className="control-group">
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
        <SteadyNote roomFor={Object.values(COUNT_NOTES)}>{countNote(layout)}</SteadyNote>
      </div>
      <div className="control-group">
        <PillSlider
          label="Ruimte tussen de lijsten"
          value={hanging.gap}
          scale={limitOf(design, "gap")}
          unit="cm"
          onChange={(value) => onChange({ gap: value })}
        />
        <SteadyNote roomFor={GAP_NOTES}>{gapNote(layout)}</SteadyNote>
        <PillSlider
          label="Ruimte boven het bedje"
          value={hanging.clearance}
          scale={limitOf(design, "clearance")}
          unit="cm"
          onChange={(value) => onChange({ clearance: value })}
        />
        <SteadyNote roomFor={reachNotes(room.cot.mattress)}>
          {reachNote(undersideOf(room, hanging), room.cot.mattress)}
        </SteadyNote>
        <HeadroomSlider
          layout={layout}
          spaceAbove={ceiling - hangsFrom}
          hanging={hanging}
          hungFor={shown.hanging.headroom?.cm ?? null}
          onChange={onChange}
        />
        <SteadyNote roomFor={middleNotes(ceiling)}>
          {fitting ? middleNote(hangsFrom + layout.height / 2, ceiling) : "Er hangt nu niets."}
        </SteadyNote>
      </div>
    </>
  );
}

function countNote({ frames, hasOthers }: Layout): string {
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

interface CountSliderProps {
  readonly of: Counted;
  readonly label: string;
  readonly unit: Unit;
  readonly layout: Layout;
  /** Its pins are everything that the user has set, also what had to give way to a newer choice. */
  readonly hanging: Hanging;
  /** The pins that the layout was made for. */
  readonly asked: readonly Pin[];
  readonly onChange: (wishes: Wishes) => void;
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
  /** The space that was set when this layout was made. */
  readonly hungFor: number | null;
  readonly onChange: (wishes: Wishes) => void;
}

function HeadroomSlider({ layout, spaceAbove, hanging, hungFor, onChange }: HeadroomSliderProps) {
  const { headroom, seed } = hanging;
  const asked = headroom?.cm ?? null;
  const { space, stops } = headroomOf(layout, spaceAbove, asked === hungFor ? null : asked);
  return (
    <PillSlider
      label="Ruimte tot het plafond"
      value={space}
      scale={scaleOf(stops)}
      unit="cm"
      onChange={(cm) => onChange(setHeadroom(hanging, { cm, seed }))}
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
