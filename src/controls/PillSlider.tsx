import { useId, useRef, useState, type ReactElement, type ReactNode } from "react";
import { RollingNumber } from "./RollingNumber";
import { stepTo, type Scale } from "./scale";
import { unitFor, withUnit, type OneOrMany, type Unit } from "./unit";
import { usePillDrag } from "./usePillDrag";
import "./pill-slider.css";

interface PillProps {
  readonly label: string;
  readonly value: number;
  readonly scale: Scale;
  readonly unit: Unit;
  readonly onChange: (value: number) => void;
  /** Sits next to the label, for example a button that hands the choice back to the tool. */
  readonly children?: ReactNode;
}

interface CountProps extends PillProps {
  readonly unit: OneOrMany;
  readonly note?: never;
}

interface LengthProps extends PillProps {
  readonly unit: "cm";
  readonly note: ReactElement;
}

export function PillSlider({ note, ...pill }: CountProps | LengthProps) {
  return (
    <>
      <Pill {...pill} />
      {note}
    </>
  );
}

function Pill({ label, value, scale, unit, onChange, children }: PillProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  /** A slider that switches off while it has the focus takes the keyboard off the page. */
  const [hasFocus, setHasFocus] = useState(false);
  const { min, max, step } = scale;
  const { pill, rail, mostLabel, pillProps, onKeyDown, onBlur } = usePillDrag({
    value,
    scale,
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
          {withUnit(max, unit)}
        </span>
        <div className="pill-cast" aria-hidden="true">
          <div className="pill-fill">
            <RollingNumber value={value} places={String(max).length} />
            <span>{unitFor(value, unit)}</span>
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
          disabled={min === max && !hasFocus}
          aria-valuetext={withUnit(value, unit)}
          onKeyDown={onKeyDown}
          onFocus={() => setHasFocus(true)}
          onBlur={() => {
            setHasFocus(false);
            onBlur();
          }}
          onChange={(event) => onChange(stepTo(event.target.valueAsNumber, value, scale))}
        />
      </div>
    </div>
  );
}
