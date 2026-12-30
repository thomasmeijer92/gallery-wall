import { useId, useState, type KeyboardEvent } from "react";
import { clampTo, type Limit } from "../design/limits";
import { readCm } from "./number";
import "./number-field.css";

interface NumberFieldProps {
  readonly label: string;
  readonly value: number;
  readonly limit: Limit;
  readonly onChange: (value: number) => void;
}

const SHIFT_STEPS = 10;

/** A measurement in whole centimetres. It takes what you type when you press enter or leave, never while you type. */
export function NumberField({ label, value, limit, onChange }: NumberFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  function commit(text: string) {
    setDraft(null);
    const typed = readCm(text);
    if (typed !== null) onChange(clampTo(typed, limit));
  }

  function stepBy(steps: number) {
    const from = draft === null ? value : (readCm(draft) ?? value);
    setDraft(null);
    onChange(clampTo(from + steps * limit.step, limit));
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const steps = event.shiftKey ? SHIFT_STEPS : 1;
    if (event.key === "ArrowUp") stepBy(steps);
    else if (event.key === "ArrowDown") stepBy(-steps);
    else if (event.key === "Enter") commit(draft ?? String(value));
    else if (event.key === "Home") onChange(limit.min);
    else if (event.key === "End") onChange(limit.max);
    else return;
    event.preventDefault();
  }

  return (
    <div className="number-field">
      <label htmlFor={id}>{label}</label>
      <div className="number-box">
        <input
          id={id}
          className="number-input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          role="spinbutton"
          aria-valuemin={limit.min}
          aria-valuemax={limit.max}
          aria-valuenow={value}
          aria-valuetext={`${value} cm`}
          value={draft ?? String(value)}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={(event) => commit(event.target.value)}
        />
        <span className="number-unit" aria-hidden="true">
          cm
        </span>
      </div>
    </div>
  );
}
