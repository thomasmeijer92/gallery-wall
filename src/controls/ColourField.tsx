import { useId, useState, type KeyboardEvent } from "react";
import { hexFrom } from "../look/hex";
import { FieldHead } from "./FieldHead";
import "./colour-field.css";

interface ColourFieldProps {
  readonly label: string;
  readonly value: string;
  readonly onChange: (hex: string) => void;
}

/** A colour as a swatch that opens the picker of the browser, next to the code, because people copy that from a tin. */
export function ColourField({ label, value, onChange }: ColourFieldProps) {
  const id = useId();
  const hintId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [isUnread, setUnread] = useState(false);

  function choose(hex: string) {
    setUnread(false);
    onChange(hex);
  }

  function commit(text: string) {
    setDraft(null);
    const hex = hexFrom(text);
    setUnread(hex === null);
    if (hex !== null && hex !== value) onChange(hex);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") commit(draft ?? value);
    else if (event.key === "Escape" && draft !== null) setDraft(null);
    else return;
    event.preventDefault();
  }

  return (
    <div className="colour-field">
      <FieldHead inputId={id} label={label} hintId={hintId} hint={isUnread ? "zoals #a1b2c3" : null} />
      <div className="colour-box">
        <input
          className="colour-pick"
          type="color"
          value={value}
          aria-label={`${label}, kies met de kleurenkiezer`}
          onChange={(event) => choose(event.target.value)}
        />
        <input
          id={id}
          className="colour-code"
          type="text"
          inputMode="text"
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          enterKeyHint="done"
          spellCheck={false}
          aria-describedby={hintId}
          value={draft ?? value}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          onBlur={(event) => commit(event.target.value)}
        />
      </div>
    </div>
  );
}
