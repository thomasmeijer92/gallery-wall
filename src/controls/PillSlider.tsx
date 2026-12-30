import { useId, useRef, type ReactNode } from "react";
import { RollingNumber } from "./RollingNumber";
import { usePillDrag } from "./usePillDrag";
import "./pill-slider.css";

interface PillSliderProps {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly unit: string;
  /** Turns a value into the number to show, for a slider that walks through a list of choices. */
  readonly read?: (value: number) => number;
  readonly onChange: (value: number) => void;
  /** Sits next to the label, for example a button that hands the choice back to the tool. */
  readonly children?: ReactNode;
}

export function PillSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  read = (shown) => shown,
  onChange,
  children,
}: PillSliderProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const { pill, rail, mostLabel, pillProps, onKeyDown, onBlur } = usePillDrag({
    value,
    scale: { min, max, step },
    onChange,
    input,
  });

  return (
    <div className="pill-slider">
      <div className="pill-head">
        <label htmlFor={id}>{label}</label>
        {children}
      </div>
      <div className="pill" ref={pill} {...pillProps}>
        <span className="pill-max" ref={mostLabel} aria-hidden="true">
          {read(max)} {unit}
        </span>
        <div className="pill-cast" aria-hidden="true">
          <div className="pill-fill">
            <RollingNumber value={read(value)} places={String(read(max)).length} />
            <span>{unit}</span>
          </div>
        </div>
        <div className="pill-rail" ref={rail}>
          <div className="pill-grip" />
        </div>
        <input
          ref={input}
          id={id}
          className="pill-input"
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={`${read(value)} ${unit}`}
          onKeyDown={onKeyDown}
          onBlur={onBlur}
          onChange={(event) => onChange(event.target.valueAsNumber)}
        />
      </div>
    </div>
  );
}
