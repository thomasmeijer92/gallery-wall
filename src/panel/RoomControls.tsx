import type { ReactNode, SetStateAction } from "react";
import { NumberField } from "../controls/NumberField";
import { PillSlider } from "../controls/PillSlider";
import { EXAMPLE_DESIGN, type Hanging, type SettledDesign, type Wishes } from "../design/design";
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
  readonly design: SettledDesign;
  readonly wished: Wishes;
  /** Whether nothing hangs on the wall but the frames that the user has already. */
  readonly fitsOnlyOwned: boolean;
  readonly onChange: (update: SetStateAction<Wishes>) => void;
  readonly undo: Wishes | null;
  readonly onUndoChange: (undo: Wishes | null) => void;
}

export function RoomControls({ design, wished, fitsOnlyOwned, onChange, undo, onUndoChange }: RoomControlsProps) {
  const canUndo = undo !== null && wished === EXAMPLE_DESIGN;
  const { hanging } = design;
  const room = { design, wished, onChange };
  const changeHanging = (change: Partial<Wishes["hanging"]>) =>
    onChange((old) => ({ ...old, hanging: { ...old.hanging, ...change } }));

  const fixed = fixedFormat(hanging.formats, hanging.owned);

  return (
    <>
      <Measurements
        legend="Kamer"
        fields={[
          { of: "wallWidth", label: "Breedte" },
          { of: "depth", label: "Diepte" },
          { of: "ceiling", label: "Plafond" },
        ]}
        note="Meet de breedte langs de muur waar de lijsten komen. De diepte zie je alleen in de kamer."
        {...room}
      />
      <Measurements
        legend="Plek voor de lijsten"
        fields={[
          { of: "from", label: "Vanaf" },
          { of: "to", label: "Tot" },
        ]}
        note="Gemeten vanaf de linkerhoek. Het bedje staat er midden onder."
        {...room}
      />
      <Measurements
        legend="Bedje"
        fields={[
          { of: "cotWidth", label: "Breedte" },
          { of: "cotDepth", label: "Diepte" },
          { of: "cotHeight", label: "Bovenrand" },
          { of: "mattress", label: "Matras" },
        ]}
        note="Breedte is de kant langs de muur. Bovenrand en matras zijn hoogtes vanaf de vloer. De diepte zie je alleen in de kamer."
        {...room}
      />
      <Measurements
        legend="Raam"
        fields={[
          { of: "windowFrom", label: "Afstand" },
          { of: "windowWidth", label: "Breedte" },
          { of: "sill", label: "Vensterbank" },
          { of: "windowHeight", label: "Hoogte" },
        ]}
        note="Het raam zie je alleen in de kamer. Het zit in de muur links, op deze afstand van de muur met de lijsten. Breedte en hoogte zijn van het raam zelf, de vensterbank meet je vanaf de vloer."
        {...room}
      />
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
          note={
            <SteadyNote roomFor={[outsideNote({ ...hanging, rim: limitOf(design, "rim").max })]}>
              {outsideNote(hanging)}
            </SteadyNote>
          }
        />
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

type About<Label extends string> = `${string}${Label | Uncapitalize<Label>}${string}`;

interface MeasurementsProps<Label extends string> extends Pick<RoomControlsProps, "design" | "wished" | "onChange"> {
  readonly legend: string;
  readonly fields: readonly { readonly of: Measurement; readonly label: Label }[];
  readonly note: About<NoInfer<Label>>;
}

function Measurements<Label extends string>(props: MeasurementsProps<Label>) {
  const { legend, fields, note, design, wished, onChange } = props;
  return (
    <Group legend={legend}>
      <div className="room-grid">
        {fields.map(({ of, label }) => (
          <NumberField
            key={of}
            label={label}
            value={valueOf(design, of)}
            wished={valueOf(wished, of)}
            limit={limitOf(design, of)}
            onChange={(value) => onChange((old) => setMeasurement(old, of, value))}
          />
        ))}
        <p className="note room-wide">{note}</p>
      </div>
    </Group>
  );
}
