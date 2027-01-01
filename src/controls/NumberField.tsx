import { useId, useState, type KeyboardEvent } from "react";
import { clampTo, type Limit } from "../design/limits";
import { FieldHead } from "./FieldHead";
import { readCm } from "./number";
import "./number-field.css";

interface NumberFieldProps {
  readonly label: string;
  readonly value: number;
  /** What the user asked for. The field shows its limit next to the label while that does not fit. */
  readonly wished: number;
  readonly limit: Limit;
  readonly onChange: (value: number) => void;
}

const SHIFT_STEPS = 10;

/** A measurement in whole centimetres. It takes what you type when you press enter or leave, never while you type. */
export function NumberField({ label, value, wished, limit, onChange }: NumberFieldProps) {
  const id = useId();
  const hintId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [isUnread, setUnread] = useState(false);

  function commit() {
    if (draft === null) return;
    setDraft(null);
    const typed = readCm(draft);
    setUnread(typed === null);
    if (typed !== null) onChange(Math.round(typed));
  }

  function stepBy(steps: number) {
    const from = draft === null ? value : (readCm(draft) ?? value);
    setDraft(null);
    setUnread(false);
    onChange(clampTo(from + steps * limit.step, limit));
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const steps = event.shiftKey ? SHIFT_STEPS : 1;
    if (event.key === "ArrowUp") stepBy(steps);
    else if (event.key === "ArrowDown") stepBy(-steps);
    else if (event.key === "Enter") commit();
    else if (event.key === "Escape" && draft !== null) setDraft(null);
    else return;
    event.preventDefault();
  }

  return (
    <div className="number-field">
      <FieldHead
        inputId={id}
        label={label}
        hintId={hintId}
        hint={isUnread ? `zoals ${value}` : limitNote(wished, value)}
      />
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
          aria-describedby={hintId}
          value={draft ?? String(value)}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={commit}
        />
        <span className="number-unit" aria-hidden="true">
          cm
        </span>
      </div>
    </div>
  );
}

function limitNote(wished: number, value: number): string | null {
  if (wished === value) return null;
  return wished > value ? `max ${value}` : `min ${value}`;
}
