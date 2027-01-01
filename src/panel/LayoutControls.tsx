import { LockButton } from "../controls/LockButton";
import { PillSlider } from "../controls/PillSlider";
import { scaleOf } from "../controls/scale";
import type { Unit } from "../controls/unit";
import { withUnit } from "../design/centimetres";
import { undersideOf, type Design, type Hanging } from "../design/design";
import { middleNote } from "../design/eyeLevel";
import { limitOf } from "../design/limits";
import { reachNote } from "../design/reach";
import { headroomOf } from "../layout/headroom";
import { pinsInForce, setPin } from "../layout/pins";
import { countOf, type Counted, type Layout, type Pin } from "../layout/solve";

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

export function LayoutControls({ design, shown, layout, onChange }: LayoutControlsProps) {
  const { room, hanging } = design;
  const hangsFrom = undersideOf(shown.room, shown.hanging);
  return (
    <>
      {layout && (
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
              onPin={(pins) => onChange({ pins })}
            />
          ))}
          <p className="note">
            {layout.hasOthers
              ? "Zet een aantal vast en de rest past zich aan."
              : "Met deze keuzes past er maar één indeling."}
          </p>
        </div>
      )}
      <div className="control-group">
        <PillSlider
          label="Ruimte tussen de lijsten"
          value={hanging.gap}
          scale={limitOf(design, "gap")}
          unit="cm"
          onChange={(value) => onChange({ gap: value })}
        />
        {layout && layout.frames.length > 1 && <p className="note">{gapNote(layout)}</p>}
        <PillSlider
          label="Ruimte boven het bedje"
          value={hanging.clearance}
          scale={limitOf(design, "clearance")}
          unit="cm"
          onChange={(value) => onChange({ clearance: value })}
        />
        <p className="note note-reach">{reachNote(undersideOf(room, hanging), room.cot.mattress)}</p>
        {layout && (
          <>
            <HeadroomSlider
              layout={layout}
              spaceAbove={shown.room.ceiling - hangsFrom}
              headroom={hanging.headroom?.cm ?? null}
              hungFor={shown.hanging.headroom?.cm ?? null}
              onChange={(cm) =>
                onChange({ headroom: cm === null ? null : { cm, seed: hanging.headroom?.seed ?? hanging.seed } })
              }
            />
            <p className="note">{middleNote(hangsFrom + layout.height / 2, shown.room.ceiling)}</p>
          </>
        )}
      </div>
    </>
  );
}

/** The gaps in a block give a little, or the outside edges would not run straight. */
function gapNote({ gaps }: Layout): string {
  const [least, most] = [Math.round(gaps.min), Math.round(gaps.max)];
  if (most === 0) return "De lijsten hangen strak tegen elkaar. Hier en daar zit er hooguit een halve centimeter tussen.";
  const space = least === most ? `ongeveer ${withUnit(most)}` : `${least} tot ${withUnit(most)}`;
  return `Tussen de lijsten zit ${space}, zodat de buitenranden recht lopen.`;
}

interface CountSliderProps {
  readonly of: Counted;
  readonly label: string;
  readonly unit: Unit;
  readonly layout: Layout;
  /** Its pins are everything that the user has set, also what had to give way to a newer choice. */
  readonly hanging: Hanging;
  /** The pins that the layout was made for. */
  readonly asked: readonly Pin[];
  readonly onPin: (pins: readonly Pin[]) => void;
}

function CountSlider({ of, label, unit, layout, hanging, asked, onPin }: CountSliderProps) {
  const { pins, seed } = hanging;
  const inForce = pinsInForce(pins, asked, layout.pins);
  const own = inForce.find((pin) => pin.of === of);
  const value = own?.count ?? countOf(layout.mix, of);
  const pin = (count: number) => onPin(setPin(pins, inForce, { of, count, seed }));
  const letGo = () => onPin(pins.filter((other) => other.of !== of));
  return (
    <PillSlider label={label} value={value} scale={scaleOf(layout.counts[of])} unit={unit} onChange={pin}>
      <LockButton subject={label} isLocked={own !== undefined} onToggle={() => (own ? letGo() : pin(value))} />
    </PillSlider>
  );
}

interface HeadroomSliderProps {
  readonly layout: Layout;
  /** From the underside of the gallery wall to the ceiling. */
  readonly spaceAbove: number;
  /** The space that the user has set, and the one that was set when this layout was made. */
  readonly headroom: number | null;
  readonly hungFor: number | null;
  readonly onChange: (headroom: number | null) => void;
}

function HeadroomSlider({ layout, spaceAbove, headroom, hungFor, onChange }: HeadroomSliderProps) {
  const { space, stops } = headroomOf(layout, spaceAbove, headroom === hungFor ? null : headroom);
  const isLocked = headroom !== null;
  return (
    <PillSlider label="Ruimte tot het plafond" value={space} scale={scaleOf(stops)} unit="cm" onChange={onChange}>
      <LockButton
        subject="Ruimte tot het plafond"
        isLocked={isLocked}
        onToggle={() => onChange(isLocked ? null : space)}
      />
    </PillSlider>
  );
}
