import { useRef, type MouseEvent, type RefObject } from "react";
import { CloseIcon } from "../CloseIcon";
import { SteadyText } from "../controls/SteadyText";
import { cropFor } from "../pictures/crop";
import type { Match } from "../pictures/matchFrames";
import type { Picture } from "../pictures/picture";
import type { Pictures } from "../pictures/usePictures";
import "./picture-controls.css";

interface PictureControlsProps {
  readonly pictures: Pictures;
  /** How many of the pictures hang on the wall. The rest wait for a frame. */
  readonly hanging: number;
  /** The number of frames that suits the pictures, if there is one. */
  readonly match: Match | null;
  readonly onMatchFrames: () => void;
  readonly onDivide: () => void;
}

interface PhotosNote {
  readonly afterVisit: string;
  readonly inLink: `${string} niet mee in de link.`;
}

const KEPT: PhotosNote = {
  afterVisit: "Je foto’s blijven op dit apparaat",
  inLink: "en gaan niet mee in de link.",
};

const LOST: PhotosNote = {
  afterVisit: "Je browser kan niet al je foto’s bewaren. Na dit bezoek kunnen ze weg zijn.",
  inLink: "Ze gaan ook niet mee in de link.",
};

const MOST_NAMES = 3;

const AS_MANY = "Evenveel lijsten als foto’s";

export function PictureControls({ pictures, hanging, match, onMatchFrames, onDivide }: PictureControlsProps) {
  const { pictures: all, expectedCount, reading, unreadable, areKept, canRestore } = pictures;
  const { afterVisit, inLink } = areKept ? KEPT : LOST;
  const isEmpty = all.length === 0;
  const addControl = useRef<HTMLInputElement>(null);

  /** Keeps the keyboard in the list of thumbnails, which the removed button would otherwise leave. */
  function removeAndStay(event: MouseEvent<HTMLButtonElement>, picture: Picture) {
    const item = event.currentTarget.closest("li");
    const neighbour = item?.nextElementSibling ?? item?.previousElementSibling;
    (neighbour?.querySelector("button") ?? addControl.current)?.focus({ preventScroll: event.detail > 0 });
    pictures.remove([picture], event.detail > 1);
  }

  /** Hands the keyboard over before the button that was pressed goes away. Under a pointer the page stays put. */
  function handOver({ detail }: MouseEvent, act: () => void) {
    addControl.current?.focus({ preventScroll: detail > 0 });
    act();
  }

  return (
    <div className="pictures">
      <div className="control-group">
        <AddPictures onAdd={pictures.add} control={addControl} />
        <p className="note" role="status">
          {`${afterVisit} ${inLink}`}
        </p>
      </div>
      <p className="note">
        <span role="status">{reading.total > 0 ? "Foto’s inlezen…" : countNote(all.length, hanging)}</span>
        {reading.total > 0 && ` ${reading.done} van ${reading.total}`}
        {expectedCount === 0 && <span className="pictures-drag"> Je kunt ze ook op de muur slepen.</span>}
      </p>
      {unreadable.length > 0 && (
        <div className="pictures-message" role="alert">
          <p className="note">{unreadableNote(unreadable)}</p>
          <button
            className="button button-quiet"
            type="button"
            onClick={(event) => handOver(event, pictures.forgetUnreadable)}
          >
            Oké
          </button>
        </div>
      )}
      {expectedCount > 0 && (
        <ul className="thumbs" aria-label="Je foto’s">
          {all.map((picture) => (
            <li key={picture.id} className="thumb">
              <img
                src={picture.url}
                alt={picture.name}
                draggable={false}
                style={{ objectPosition: squareOf(picture) }}
              />
              <button
                className="thumb-remove"
                type="button"
                aria-label={`${picture.name} verwijderen`}
                onClick={(event) => removeAndStay(event, picture)}
              >
                <CloseIcon />
              </button>
            </li>
          ))}
          {Array.from({ length: reading.total }, (_, place) => (
            <li key={place} className="thumb" aria-hidden="true" />
          ))}
        </ul>
      )}
      <div className="control-group">
        {expectedCount > 0 && (
          <div className="button-row">
            <button
              className="button button-quiet"
              type="button"
              aria-disabled={isEmpty}
              onClick={isEmpty ? undefined : onDivide}
            >
              Wissel foto’s
            </button>
            {match && (
              <button
                className="button button-quiet"
                type="button"
                aria-disabled={match.isMade}
                onClick={match.isMade ? undefined : onMatchFrames}
              >
                <SteadyText roomFor={[AS_MANY]}>{match.count === expectedCount ? AS_MANY : "Meer lijsten"}</SteadyText>
              </button>
            )}
          </div>
        )}
        <div className="button-row">
          {expectedCount > 0 && (
            <button
              className="button button-quiet"
              type="button"
              aria-disabled={isEmpty}
              onClick={isEmpty ? undefined : (event) => handOver(event, () => pictures.remove(all))}
            >
              Alles verwijderen
            </button>
          )}
          {canRestore && (
            <button
              className="button button-quiet"
              type="button"
              onClick={(event) => handOver(event, pictures.restore)}
            >
              Ongedaan maken
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface AddPicturesProps {
  readonly onAdd: (files: readonly File[]) => void;
  readonly control: RefObject<HTMLInputElement | null>;
}

function AddPictures({ onAdd, control }: AddPicturesProps) {
  return (
    <label className="button pictures-add">
      Foto’s toevoegen
      <input
        ref={control}
        type="file"
        accept="image/*"
        multiple
        onChange={(event) => {
          onAdd([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
      />
    </label>
  );
}

/** Shows the part that a square frame shows. CSS wants the share of the cut-off part that lies before it. */
function squareOf(picture: Picture): string {
  const { x, y, width, height } = cropFor(picture, 1, 1);
  const share = (start: number, cutOff: number) => `${cutOff > 0 ? (100 * start) / cutOff : 50}%`;
  return `${share(x, picture.width - width)} ${share(y, picture.height - height)}`;
}

function countNote(total: number, hanging: number): string {
  if (total === 0) return "Voeg je eigen foto’s toe en de muur vult zich ermee.";
  const waiting = total - hanging;
  const hangs = hanging === 1 ? "1 foto hangt" : `${hanging} foto’s hangen`;
  if (waiting === 0) return `${hangs} aan de muur.`;
  const waits = waiting === 1 ? "1 wacht" : `${waiting} wachten`;
  return `${hangs} aan de muur, ${waits} op een lijst.`;
}

function unreadableNote(names: readonly string[]): string {
  if (names.length === 1) return `Je browser kan ${names[0]} niet openen. Probeer een jpg of png.`;
  const rest = names.length - MOST_NAMES;
  const list = names.slice(0, MOST_NAMES).join(", ") + (rest > 0 ? ` en nog ${rest}` : "");
  return `Je browser kan deze bestanden niet openen: ${list}. Probeer ze als jpg of png.`;
}
