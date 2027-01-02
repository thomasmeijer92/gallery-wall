import type { ReactNode, SetStateAction } from "react";
import { NumberField } from "../controls/NumberField";
import { PillSlider } from "../controls/PillSlider";
import { EXAMPLE_DESIGN, type Design, type Hanging } from "../design/design";
import { limitOf, setMeasurement, valueOf, type Measurement } from "../design/limits";
import {
  fixedFormat,
  FORMATS,
  FORMAT_IDS,
  nameOf,
  needsCompany,
  switchFormat,
  type FormatId,
} from "../layout/formats";
import { SteadyNote } from "./SteadyNote";
import "./room-controls.css";

interface RoomControlsProps {
  readonly design: Design;
  /** The design as the user asked for it, also where the room has no space for it yet. */
  readonly wished: Design;
  /** Whether nothing hangs on the wall but the frames that the user has already. */
  readonly fitsOnlyOwned: boolean;
  readonly onChange: (update: SetStateAction<Design>) => void;
  /** The design from before the example came back, until the user undoes that. */
  readonly undo: Design | null;
  readonly onUndoChange: (undo: Design | null) => void;
}

export function RoomControls({ design, wished, fitsOnlyOwned, onChange, undo, onUndoChange }: RoomControlsProps) {
  const canUndo = undo !== null && wished === EXAMPLE_DESIGN;
  const { hanging } = design;
  const changeHanging = (change: Partial<Hanging>) =>
    onChange((old) => ({ ...old, hanging: { ...old.hanging, ...change } }));

  const fixed = fixedFormat(hanging.formats, hanging.owned);

  return (
    <>
      <Group legend="Kamer">
        <div className="room-grid">
          <RoomNumber design={design} wished={wished} of="wallWidth" label="Breedte" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="depth" label="Diepte" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="ceiling" label="Plafond" onChange={onChange} />
          <p className="note room-wide">
            Meet de breedte langs de muur waar de lijsten komen. De diepte zie je alleen in de kamer.
          </p>
        </div>
      </Group>
      <Group legend="Plek voor de lijsten">
        <div className="room-grid">
          <RoomNumber design={design} wished={wished} of="from" label="Vanaf" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="to" label="Tot" onChange={onChange} />
          <p className="note room-wide">Gemeten vanaf de linkerhoek. Het bedje staat er midden onder.</p>
        </div>
      </Group>
      <Group legend="Bedje">
        <div className="room-grid">
          <RoomNumber design={design} wished={wished} of="cotWidth" label="Breedte" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="cotDepth" label="Diepte" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="cotHeight" label="Bovenrand" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="mattress" label="Matras" onChange={onChange} />
          <p className="note room-wide">
            Breedte is de kant langs de muur. Bovenrand en matras zijn hoogtes vanaf de vloer. De diepte zie je alleen in de
            kamer.
          </p>
        </div>
      </Group>
      <Group legend="Raam">
        <div className="room-grid">
          <RoomNumber design={design} wished={wished} of="windowFrom" label="Afstand" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="windowWidth" label="Breedte" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="sill" label="Vensterbank" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="windowHeight" label="Hoogte" onChange={onChange} />
          <p className="note room-wide">
            Het raam zie je alleen in de kamer. Het zit in de muur links, op deze afstand van de muur met de lijsten. Breedte
            en hoogte zijn van het raam zelf, de vensterbank meet je vanaf de vloer.
          </p>
        </div>
      </Group>
      <Group legend="Lijsten die je al hebt">
        <PillSlider
          label="Aantal"
          value={hanging.owned.count}
          scale={limitOf(design, "ownedCount")}
          unit={["lijst", "lijsten"]}
          onChange={(value) => changeHanging({ owned: { ...hanging.owned, count: value } })}
        />
        <fieldset className="choices">
          <legend>Formaat</legend>
          <div className="formats">
            {FORMAT_IDS.map((format) => (
              <label key={format} className="format">
                <input
                  type="radio"
                  name="owned-format"
                  checked={format === hanging.owned.format}
                  onChange={() => changeHanging({ owned: { ...hanging.owned, format } })}
                />
                {nameOf(format)}
              </label>
            ))}
          </div>
        </fieldset>
      </Group>
      <Group legend="Formaten om uit te kiezen">
        <div className="formats">
          {FORMAT_IDS.map((format) => (
            <label key={format} className="format">
              <input
                type="checkbox"
                checked={hanging.formats.includes(format) || format === fixed}
                disabled={format === fixed}
                onChange={() => changeHanging({ formats: switchFormat(hanging.formats, format, fixed) })}
              />
              {nameOf(format)}
            </label>
          ))}
        </div>
        <SteadyNote roomFor={Object.values(SIZES_NOTES)}>
          {fitsOnlyOwned ? onlyOwnedNote(hanging) : sizesNote(hanging, fixed)}
        </SteadyNote>
        <PillSlider
          label="Rand links en rechts samen"
          value={hanging.rim}
          scale={limitOf(design, "rim")}
          unit="cm"
          onChange={(value) => changeHanging({ rim: value })}
        />
        <SteadyNote roomFor={[outsideNote({ ...hanging, rim: limitOf(design, "rim").max })]}>
          {outsideNote(hanging)}
        </SteadyNote>
      </Group>
      <div className="button-row">
        {canUndo && undo !== null ? (
          <button
            className="button button-quiet"
            type="button"
            onClick={() => {
              onChange(undo);
              onUndoChange(null);
            }}
          >
            Ongedaan maken
          </button>
        ) : (
          <button
            className="button button-quiet"
            type="button"
            onClick={() => {
              onUndoChange(wished);
              onChange(EXAMPLE_DESIGN);
            }}
          >
            Terug naar het voorbeeld
          </button>
        )}
      </div>
    </>
  );
}

const SIZES_NOTES = {
  free: "De tool kiest uit de formaten die aanstaan.",
  last: "Minstens één formaat blijft aan.",
  small: "Je eigen formaat doet altijd mee. Zo klein hangt alleen mooi met meer van dezelfde maat.",
};

function sizesNote({ owned: { format, count } }: Hanging, fixed: FormatId | null): string {
  if (fixed === null) return SIZES_NOTES.free;
  return count > 0 && needsCompany(format) ? SIZES_NOTES.small : SIZES_NOTES.last;
}

function onlyOwnedNote({ owned: { count } }: Hanging): string {
  return `Naast je eigen ${count === 1 ? "lijst" : "lijsten"} past er nu niets.`;
}

function outsideNote({ owned: { format }, rim }: Hanging): string {
  const { short, long } = FORMATS[format];
  return `Een lijst van ${nameOf(format)} is aan de buitenkant ${short + rim} bij ${long + rim} cm.`;
}

interface GroupProps {
  readonly legend: string;
  readonly children: ReactNode;
}

function Group({ legend, children }: GroupProps) {
  return (
    <fieldset className="choices room-group">
      <legend>{legend}</legend>
      {children}
    </fieldset>
  );
}

interface RoomNumberProps {
  readonly design: Design;
  readonly wished: Design;
  readonly of: Measurement;
  readonly label: string;
  readonly onChange: (update: SetStateAction<Design>) => void;
}

function RoomNumber({ design, wished, of, label, onChange }: RoomNumberProps) {
  return (
    <NumberField
      label={label}
      value={valueOf(design, of)}
      wished={valueOf(wished, of)}
      limit={limitOf(design, of)}
      onChange={(value) => onChange((old) => setMeasurement(old, of, value))}
    />
  );
}
