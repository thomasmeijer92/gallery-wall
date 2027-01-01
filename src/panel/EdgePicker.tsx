import { contour, FACE_WIDTH, toPath, type EdgeStyle } from "../look/contour";
import type { EdgeChoice } from "../look/dress";
import "./edge-picker.css";

interface EdgePickerProps {
  readonly value: EdgeChoice;
  readonly onChange: (edge: EdgeChoice) => void;
}

const CHOICES = [
  { edge: "straight", label: "Strak" },
  { edge: "wavy", label: "Golf" },
  { edge: "ribbed", label: "Ribbel" },
  { edge: "mix", label: "Mix" },
] as const satisfies readonly { edge: EdgeChoice; label: string }[];

export function EdgePicker({ value, onChange }: EdgePickerProps) {
  return (
    <fieldset className="choices">
      <legend>Rand van de lijsten</legend>
      <div className="edges">
        {CHOICES.map(({ edge, label }) => (
          <label key={edge} className="edge">
            <input type="radio" name="edge" checked={edge === value} onChange={() => onChange(edge)} />
            <svg viewBox="0 0 36 36" aria-hidden="true">
              {edge === "mix" ? (
                <>
                  <SmallFrame edge="wavy" x={0} y={0} size={19} />
                  <SmallFrame edge="straight" x={21} y={2} size={13} />
                  <SmallFrame edge="ribbed" x={19} y={18} size={17} />
                  <SmallFrame edge="straight" x={5} y={22} size={11} />
                </>
              ) : (
                <SmallFrame edge={edge} x={2} y={2} size={32} />
              )}
            </svg>
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface SmallFrameProps {
  readonly edge: EdgeStyle;
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

function SmallFrame({ edge, x, y, size }: SmallFrameProps) {
  const face = FACE_WIDTH[edge] + 0.6;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={toPath(contour(size, size, edge))} />
      <rect className="edge-inside" x={face} y={face} width={size - 2 * face} height={size - 2 * face} />
    </g>
  );
}
