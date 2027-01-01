import { useState } from "react";

interface Glyph {
  readonly key: number;
  readonly digit: string;
  readonly isLeaving: boolean;
}

interface RollingNumberProps {
  readonly value: number;
  /** How many digits the largest value has. Each place keeps its own digit, so the others can stand still. */
  readonly places: number;
}

const MOST_GLYPHS = 3;

/** Shows a whole number whose digits roll up when it grows and down when it shrinks. */
export function RollingNumber({ value, places }: RollingNumberProps) {
  const [shown, setShown] = useState({ value, direction: "up" });
  if (shown.value !== value) setShown({ value, direction: value > shown.value ? "up" : "down" });

  const digits = String(value).padStart(places, " ");
  return (
    <span className="rolling" data-direction={shown.direction}>
      {[...digits].map((digit, i) => (
        <RollingDigit key={digits.length - i} digit={digit.trim()} />
      ))}
    </span>
  );
}

function RollingDigit({ digit }: { readonly digit: string }) {
  const [glyphs, setGlyphs] = useState<readonly Glyph[]>([{ key: 0, digit, isLeaving: false }]);
  const current = glyphs.at(-1);
  if (current && current.digit !== digit) {
    const leaving = glyphs.map((glyph) => ({ ...glyph, isLeaving: true }));
    setGlyphs([...leaving, { key: current.key + 1, digit, isLeaving: false }].slice(-MOST_GLYPHS));
  }

  return (
    <span
      className="rolling-place"
      data-empty={digit === "" || undefined}
      onTransitionEnd={({ propertyName, target, currentTarget }) => {
        const hasArrived = propertyName === "opacity" && target === currentTarget.lastElementChild;
        if (hasArrived) setGlyphs((all) => all.slice(-1));
      }}
    >
      {glyphs.map((glyph) => (
        <span key={glyph.key} className="rolling-digit" data-leaving={glyph.isLeaving || undefined}>
          {glyph.digit}
        </span>
      ))}
    </span>
  );
}
