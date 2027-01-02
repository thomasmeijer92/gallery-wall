import { Swatches } from "../controls/Swatches";
import type { PlacedFrame } from "../layout/solve";
import { FRAME_COLOURS, OWNED_COLOURS } from "../look/colours";
import type { FrameStyle } from "../look/dress";
import { withOtherColours } from "../look/otherColours";
import { surprise } from "../look/surprise";
import { EdgePicker } from "./EdgePicker";

interface StyleControlsProps {
  readonly style: FrameStyle;
  readonly frames: readonly PlacedFrame[];
  /** False when every frame on the wall is still to buy. */
  readonly hasOwned: boolean;
  readonly onChange: (style: FrameStyle) => void;
}

export function StyleControls({ style, frames, hasOwned, onChange }: StyleControlsProps) {
  return (
    <>
      <EdgePicker value={style.edge} onChange={(edge) => onChange({ ...style, edge })} />
      <Swatches
        legend="Kleuren van de lijsten"
        colours={FRAME_COLOURS}
        selected={style.palette}
        pick="many"
        onChange={(palette) => onChange({ ...style, palette })}
      />
      <div className="button-row">
        <button className="button button-quiet" type="button" onClick={() => onChange(withOtherColours(frames, style))}>
          Wissel kleuren
        </button>
        <button className="button button-quiet" type="button" onClick={() => onChange(surprise(style))}>
          Verras me
        </button>
      </div>
      {hasOwned && (
        <Swatches
          legend="Kleur van de lijsten die je al hebt"
          colours={OWNED_COLOURS}
          selected={[style.owned]}
          pick="one"
          onChange={([owned = style.owned]) => onChange({ ...style, owned })}
        />
      )}
    </>
  );
}
