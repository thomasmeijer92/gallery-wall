import { ColourField } from "../controls/ColourField";
import type { Look } from "../design/design";
import "./room-controls.css";

interface RoomColoursProps {
  readonly look: Look;
  readonly onChange: (change: Partial<Look>) => void;
}

export function RoomColours({ look, onChange }: RoomColoursProps) {
  return (
    <fieldset className="choices room-group">
      <legend>Kleuren van de kamer</legend>
      <ColourField label="Muur" value={look.wall} onChange={(wall) => onChange({ wall })} />
      <ColourField label="Kasten" value={look.accent} onChange={(accent) => onChange({ accent })} />
      <ColourField label="Gordijn" value={look.curtain} onChange={(curtain) => onChange({ curtain })} />
      <p className="note">De kasten en het gordijn zie je alleen in de kamer.</p>
    </fieldset>
  );
}
