import { LockButton } from "../controls/LockButton";
import { PillSlider } from "../controls/PillSlider";
import { mostClearance, undersideOf, type Hanging, type Room } from "../design/design";
import { reachNote } from "../design/reach";
import { countOf, type Counted, type Layout, type Pin } from "../layout/solve";

interface LayoutControlsProps {
  readonly room: Room;
  readonly hanging: Hanging;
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

const WIDEST_GAP = 15;
const LEAST_CLEARANCE = 20;
const CLEARANCE_STEP = 5;

export function LayoutControls({ room, hanging, layout, isUpToDate, onChange }: LayoutControlsProps) {
  const highest = Math.floor(mostClearance(room, hanging) / CLEARANCE_STEP) * CLEARANCE_STEP;
  const pins = layout && isUpToDate ? layout.pins : hanging.pins;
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
          min={0}
          max={WIDEST_GAP}
          unit="cm"
          onChange={(gap) => onChange({ gap })}
        />
        <PillSlider
          label="Ruimte boven het bedje"
          value={hanging.clearance}
          min={LEAST_CLEARANCE}
          max={Math.max(highest, hanging.clearance)}
          step={CLEARANCE_STEP}
          unit="cm"
          onChange={(clearance) => onChange({ clearance })}
        />
        <p className="note">{reachNote(undersideOf(room, hanging), room.cot.mattress)}</p>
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
