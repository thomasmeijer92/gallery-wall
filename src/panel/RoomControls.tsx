import type { ReactNode, SetStateAction } from "react";
import { NumberField } from "../controls/NumberField";
import { PillSlider } from "../controls/PillSlider";
import { EXAMPLE_DESIGN, type Design, type Hanging } from "../design/design";
import { limitOf, setMeasurement, valueOf, type Measurement } from "../design/limits";
import { FORMATS, FORMAT_IDS, nameOf, needsCompany, type FormatId } from "../layout/formats";
import "./room-controls.css";

interface RoomControlsProps {
  readonly design: Design;
  /** The design as the user asked for it, also where the room has no space for it yet. */
  readonly wished: Design;
  readonly onChange: (update: SetStateAction<Design>) => void;
  /** The design from before the example came back, until the user undoes that. */
  readonly undo: Design | null;
  readonly onUndoChange: (undo: Design | null) => void;
}

export function RoomControls({ design, wished, onChange, undo, onUndoChange }: RoomControlsProps) {
  const canUndo = undo !== null && wished === EXAMPLE_DESIGN;
  const { hanging } = design;
  const changeHanging = (change: Partial<Hanging>) =>
    onChange((old) => ({ ...old, hanging: { ...old.hanging, ...change } }));

  function toggleFormat(format: FormatId) {
    const kept = hanging.formats.filter((other) => other !== format);
    if (kept.length === hanging.formats.length) {
      changeHanging({
        formats: FORMAT_IDS.filter((other) => other === format || kept.includes(other)),
      });
    } else if (kept.length > 0) {
      changeHanging({ formats: kept });
    }
  }

  /** A size that takes part whatever the user chooses, because the user already has frames of it. */
  const needed = hanging.owned.count > 0 && needsCompany(hanging.owned.format) ? hanging.owned.format : null;

  return (
    <>
      <Group legend="Kamer">
        <div className="room-grid">
          <RoomNumber design={design} wished={wished} of="wallWidth" label="Breedte" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="depth" label="Diepte" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="ceiling" label="Plafond" onChange={onChange} />
          <p className="note room-wide">Meet de breedte langs de muur waar de lijsten komen.</p>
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
          <p className="note room-wide">Bovenrand en matras zijn hoogtes vanaf de vloer.</p>
        </div>
      </Group>
      <Group legend="Raam">
        <div className="room-grid">
          <RoomNumber design={design} wished={wished} of="windowFrom" label="Afstand" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="windowWidth" label="Breedte" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="sill" label="Vensterbank" onChange={onChange} />
          <RoomNumber design={design} wished={wished} of="windowHeight" label="Hoogte" onChange={onChange} />
          <p className="note room-wide">Het raam zit in de muur links, op deze afstand van de muur met de lijsten.</p>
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
                checked={hanging.formats.includes(format) || format === needed}
                disabled={format === needed}
                onChange={() => toggleFormat(format)}
              />
              {nameOf(format)}
            </label>
          ))}
        </div>
        {needed && (
          <p className="note">
            {nameOf(needed)} doet altijd mee, want die heb je al. Zo klein hangt alleen mooi met meer van dezelfde maat.
          </p>
        )}
        <PillSlider
          label="Rand links en rechts samen"
          value={hanging.rim}
          scale={limitOf(design, "rim")}
          unit="cm"
          onChange={(value) => changeHanging({ rim: value })}
        />
        <p className="note">{outsideNote(hanging)}</p>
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
