import { LockButton } from "../controls/LockButton";
import { PillSlider } from "../controls/PillSlider";
import { undersideOf, type Design, type Hanging } from "../design/design";
import { middleNote } from "../design/eyeLevel";
import { limitOf } from "../design/limits";
import { reachNote } from "../design/reach";
import { countOf, type Counted, type Layout, type Pin } from "../layout/solve";

interface LayoutControlsProps {
  readonly design: Design;
  readonly layout: Layout | null;
  /** False while the layout still belongs to earlier choices. */
  readonly isUpToDate: boolean;
  readonly onChange: (change: Partial<Hanging>) => void;
}

const COUNTS = [
  { of: "total", label: "Aantal lijsten", unit: "lijsten" },
  { of: "small", label: "Kleine lijsten", unit: "klein" },
  { of: "medium", label: "Middelgrote lijsten", unit: "middel" },
  { of: "large", label: "Grote lijsten", unit: "groot" },
] as const satisfies readonly { of: Counted; label: string; unit: string }[];

export function LayoutControls({ design, layout, isUpToDate, onChange }: LayoutControlsProps) {
  const { room, hanging } = design;
  const gap = limitOf(design, "gap");
  const clearance = limitOf(design, "clearance");
  const pins = layout && isUpToDate ? layout.pins : hanging.pins;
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
              pins={pins}
              onPin={(changed) => onChange({ pins: changed })}
            />
          ))}
        </div>
      )}
      <div className="control-group">
        <PillSlider
          label="Ruimte tussen de lijsten"
          value={hanging.gap}
          min={gap.min}
          max={gap.max}
          unit="cm"
          onChange={(value) => onChange({ gap: value })}
        />
        <PillSlider
          label="Ruimte boven het bedje"
          value={hanging.clearance}
          min={clearance.min}
          max={clearance.max}
          step={clearance.step}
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
  readonly unit: string;
  readonly layout: Layout;
  readonly pins: readonly Pin[];
  readonly onPin: (pins: readonly Pin[]) => void;
}

function CountSlider({ of, label, unit, layout, pins, onPin }: CountSliderProps) {
  const { min, max } = layout.limits[of];
  const own = pins.find((pin) => pin.of === of);
  const others = pins.filter((pin) => pin !== own);
  const value = own?.count ?? countOf(layout.mix, of);
  const isLocked = own !== undefined;
  const pin = (count: number) => onPin([...others, { of, count }]);
  return (
    <PillSlider label={label} value={value} min={min} max={max} unit={unit} onChange={pin}>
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
  const stop = nearestIndex(spaces, wanted);
  const read = (index: number) => spaces[index] ?? 0;
  const isLocked = headroom !== null;
  return (
    <PillSlider
      label="Ruimte tot het plafond"
      value={stop}
      min={0}
      max={spaces.length - 1}
      unit="cm"
      read={read}
      onChange={(index) => onChange(read(index))}
    >
      <LockButton
        subject="Ruimte tot het plafond"
        isLocked={isLocked}
        onToggle={() => onChange(isLocked ? null : read(stop))}
      />
    </PillSlider>
  );
}

function nearestIndex(values: readonly number[], wanted: number): number {
  return values.reduce(
    (best, value, i) => (Math.abs(value - wanted) < Math.abs((values[best] ?? 0) - wanted) ? i : best),
    0,
  );
}
