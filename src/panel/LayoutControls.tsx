import { LockButton } from "../controls/LockButton";
import { PillSlider } from "../controls/PillSlider";
import { scaleOf } from "../controls/scale";
import type { Unit } from "../controls/unit";
import { undersideOf, type Design, type Hanging } from "../design/design";
import { middleNote } from "../design/eyeLevel";
import { limitOf } from "../design/limits";
import { reachNote } from "../design/reach";
import { pinsInForce } from "../layout/pins";
import { countOf, type Counted, type Layout, type Pin } from "../layout/solve";
import { nearest } from "../nearest";

interface LayoutControlsProps {
  readonly design: Design;
  readonly layout: Layout | null;
  /** False while the layout still belongs to earlier choices. */
  readonly isUpToDate: boolean;
  readonly onChange: (change: Partial<Hanging>) => void;
}

const COUNTS = [
  { of: "total", label: "Aantal lijsten", unit: ["lijst", "lijsten"] },
  { of: "small", label: "Kleine lijsten", unit: "klein" },
  { of: "medium", label: "Middelgrote lijsten", unit: "middel" },
  { of: "large", label: "Grote lijsten", unit: "groot" },
] as const satisfies readonly { of: Counted; label: string; unit: Unit }[];

export function LayoutControls({ design, layout, isUpToDate, onChange }: LayoutControlsProps) {
  const { room, hanging } = design;
  const underside = undersideOf(room, hanging);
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
              pins={hanging.pins}
              isUpToDate={isUpToDate}
              onPin={(pins) => onChange({ pins })}
            />
          ))}
          <p className="note">Zet een aantal vast en de rest past zich aan.</p>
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
        <PillSlider
          label="Ruimte boven het bedje"
          value={hanging.clearance}
          scale={limitOf(design, "clearance")}
          unit="cm"
          onChange={(value) => onChange({ clearance: value })}
        />
        <p className="note">{reachNote(underside, room.cot.mattress)}</p>
        {layout && (
          <>
            <HeadroomSlider
              layout={layout}
              spaceAbove={room.ceiling - underside}
              headroom={hanging.headroom}
              isUpToDate={isUpToDate}
              onChange={(headroom) => onChange({ headroom })}
            />
            <p className="note">{middleNote(underside + layout.height / 2, room.ceiling)}</p>
          </>
        )}
      </div>
    </>
  );
}

interface CountSliderProps {
  readonly of: Counted;
  readonly label: string;
  readonly unit: Unit;
  readonly layout: Layout;
  /** Everything that the user has set, also what had to give way to a newer choice. */
  readonly pins: readonly Pin[];
  readonly isUpToDate: boolean;
  readonly onPin: (pins: readonly Pin[]) => void;
}

function CountSlider({ of, label, unit, layout, pins, isUpToDate, onPin }: CountSliderProps) {
  const own = (isUpToDate ? layout.pins : pinsInForce(pins, layout.pins)).find((pin) => pin.of === of);
  const others = pins.filter((pin) => pin.of !== of);
  const value = own?.count ?? countOf(layout.mix, of);
  const isLocked = own !== undefined;
  const pin = (count: number) => onPin([...others, { of, count }]);
  return (
    <PillSlider label={label} value={value} scale={scaleOf(layout.counts[of])} unit={unit} onChange={pin}>
      <LockButton subject={label} isLocked={isLocked} onToggle={() => (isLocked ? onPin(others) : pin(value))} />
    </PillSlider>
  );
}

interface HeadroomSliderProps {
  readonly layout: Layout;
  /** From the underside of the gallery wall to the ceiling. */
  readonly spaceAbove: number;
  readonly headroom: number | null;
  readonly isUpToDate: boolean;
  readonly onChange: (headroom: number | null) => void;
}

/** Stops only at the heights that a block of these frames can have, so the number always matches the wall. */
function HeadroomSlider({ layout, spaceAbove, headroom, isUpToDate, onChange }: HeadroomSliderProps) {
  const spaces = layout.heights.map((height) => Math.round(spaceAbove - height)).reverse();
  const wanted = headroom === null || isUpToDate ? spaceAbove - layout.height : headroom;
  const space = nearest(spaces, wanted);
  const isLocked = headroom !== null;
  return (
    <PillSlider label="Ruimte tot het plafond" value={space} scale={scaleOf(spaces)} unit="cm" onChange={onChange}>
      <LockButton
        subject="Ruimte tot het plafond"
        isLocked={isLocked}
        onToggle={() => onChange(isLocked ? null : space)}
      />
    </PillSlider>
  );
}
