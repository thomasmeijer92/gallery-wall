import { useId, type CSSProperties, type MouseEvent } from "react";
import type { NamedColour } from "../look/colours";
import "./swatches.css";

interface SwatchesProps {
  readonly legend: string;
  readonly colours: readonly NamedColour[];
  readonly selected: readonly string[];
  /** With "one" a new colour replaces the old one. With "many" at least one colour stays. */
  readonly pick: "one" | "many";
  readonly onChange: (selected: readonly string[]) => void;
}

export function Swatches({ legend, colours, selected, pick, onChange }: SwatchesProps) {
  const group = useId();
  const own = selected
    .filter((hex) => !colours.some((colour) => colour.hex === hex))
    .map((hex) => ({ hex, name: `Eigen kleur ${hex}` }));

  function toggle(hex: string) {
    if (pick === "one") return onChange([hex]);
    const rest = selected.filter((other) => other !== hex);
    if (rest.length === selected.length) onChange([...selected, hex]);
    else if (rest.length > 0) onChange(rest);
  }

  /** An own colour leaves the row when it is switched off. The keyboard then moves on to its neighbour. */
  function moveOn({ currentTarget, detail }: MouseEvent<HTMLInputElement>, hex: string) {
    const leaves = selected.length > 1 && own.some((colour) => colour.hex === hex);
    const neighbour = leaves ? currentTarget.closest("label")?.previousElementSibling : null;
    neighbour?.querySelector("input")?.focus({ preventScroll: detail > 0 });
  }

  return (
    <fieldset className="choices">
      <legend>{legend}</legend>
      <div className="swatches">
        {[...colours, ...own].map(({ hex, name }) => (
          <label key={hex} className="swatch" title={name} style={{ "--swatch": hex } as CSSProperties}>
            <input
              type={pick === "one" ? "radio" : "checkbox"}
              name={group}
              aria-label={name}
              checked={selected.includes(hex)}
              onClick={(event) => moveOn(event, hex)}
              onChange={() => toggle(hex)}
            />
          </label>
        ))}
        <AddColour onAdd={(hex) => !selected.includes(hex) && toggle(hex)} />
      </div>
    </fieldset>
  );
}

/** React fires onChange for every colour you pass in the picker. The native change event waits until you choose. */
function AddColour({ onAdd }: { readonly onAdd: (hex: string) => void }) {
  return (
    <label className="swatch swatch-add" title="Eigen kleur kiezen">
      <svg className="icon" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M10 5v10M5 10h10" />
      </svg>
      <input
        type="color"
        aria-label="Eigen kleur kiezen"
        defaultValue="#3f8f8a"
        ref={(input) => {
          const add = () => input && onAdd(input.value);
          input?.addEventListener("change", add);
          return () => input?.removeEventListener("change", add);
        }}
      />
    </label>
  );
}
