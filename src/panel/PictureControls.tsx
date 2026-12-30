import { useRef, useState, type DragEvent, type MouseEvent, type RefObject } from "react";
import { cropFor } from "../pictures/crop";
import type { Picture } from "../pictures/picture";
import type { Pictures } from "../pictures/usePictures";
import "./picture-controls.css";

interface PictureControlsProps {
  readonly pictures: Pictures;
  /** How many of the pictures hang on the wall. The rest wait for a frame. */
  readonly hanging: number;
  /** Gives the wall as many frames as there are pictures. Null when the wall already has them. */
  readonly onMatchFrames: (() => void) | null;
}

export function PictureControls({ pictures, hanging, onMatchFrames }: PictureControlsProps) {
  const { add, remove, removeAll, divideAgain, forgetUnreadable, isReading, unreadable, areKept } = pictures;
  const [isOver, setIsOver] = useState(false);
  const addControl = useRef<HTMLInputElement>(null);
  const divideControl = useRef<HTMLButtonElement>(null);

  /** Keeps the keyboard in the list of thumbnails, which the removed button would otherwise leave. */
  function removeAndStay(event: MouseEvent<HTMLButtonElement>, id: string) {
    const item = event.currentTarget.closest("li");
    const neighbour = item?.nextElementSibling ?? item?.previousElementSibling ?? null;
    const next = neighbour?.querySelector("button") ?? null;
    remove(id);
    (next ?? addControl.current)?.focus();
  }

  /** The button is gone once the wall has as many frames as there are pictures, so the focus moves to the one beside it. */
  function matchAndStay() {
    onMatchFrames?.();
    divideControl.current?.focus();
  }

  function forgetAndStay() {
    forgetUnreadable();
    addControl.current?.focus();
  }

  function removeAllAndStay() {
    removeAll();
    addControl.current?.focus();
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsOver(false);
    add([...event.dataTransfer.files]);
  }

  return (
    <div
      className={isOver ? "pictures pictures-over" : "pictures"}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={(event) => {
        if (!inside(event)) setIsOver(false);
      }}
      onDrop={onDrop}
    >
      <div className="control-group">
        <AddPictures onAdd={add} control={addControl} />
        <p className="note" role="status">
          {areKept
            ? "Je foto's blijven op dit apparaat en gaan niet mee in de link."
            : "Je browser kan niet al je foto's bewaren. Na dit bezoek kunnen ze weg zijn."}
        </p>
      </div>
      <p className="note" role="status">
        {isReading ? "Bezig met inlezen." : countNote(pictures.pictures.length, hanging)}
        {!isReading && pictures.pictures.length === 0 && (
          <span className="pictures-drag"> Je kunt ze ook hierheen slepen.</span>
        )}
      </p>
      {unreadable.length > 0 && (
        <div className="pictures-message" role="alert">
          <p className="note">
            Deze bestanden kan je browser niet openen: {unreadable.join(", ")}. Sla ze op als jpg of png en voeg ze
            opnieuw toe.
          </p>
          <button className="button button-quiet" type="button" onClick={forgetAndStay}>
            Oké
          </button>
        </div>
      )}
      {pictures.pictures.length > 0 && (
        <>
          <ul className="thumbs" aria-label="Je foto's">
            {pictures.pictures.map((picture) => (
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
                  onClick={(event) => removeAndStay(event, picture.id)}
                >
                  <svg className="icon" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M6 6l8 8M14 6l-8 8" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
          <div className="control-group">
            <div className="button-row">
              <button ref={divideControl} className="button button-quiet" type="button" onClick={divideAgain}>
                Wissel foto's
              </button>
              {onMatchFrames && (
                <button className="button button-quiet" type="button" onClick={matchAndStay}>
                  Evenveel lijsten als foto's
                </button>
              )}
            </div>
            <RemoveAll onRemoveAll={removeAllAndStay} />
          </div>
        </>
      )}
    </div>
  );
}

interface RemoveAllProps {
  readonly onRemoveAll: () => void;
}

/**
 * Asks first, and forgets the question with the last thumbnail, so it never greets a fresh picture. The way back takes
 * the place and the focus of the question, so pressing twice never removes anything.
 */
function RemoveAll({ onRemoveAll }: RemoveAllProps) {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <div className="button-row" onClickCapture={ignoreSecondClick}>
      {isAsking ? (
        <>
          <button className="button button-quiet" type="button" onClick={() => setIsAsking(false)}>
            Annuleren
          </button>
          <button className="button button-quiet" type="button" onClick={onRemoveAll}>
            Ja, verwijder alles
          </button>
        </>
      ) : (
        <button className="button button-quiet" type="button" onClick={() => setIsAsking(true)}>
          Alles verwijderen
        </button>
      )}
    </div>
  );
}

/** The second click of a double click lands on the answer, before anyone has read the question. */
function ignoreSecondClick(event: MouseEvent) {
  if (event.detail > 1) event.stopPropagation();
}

interface AddPicturesProps {
  readonly onAdd: (files: readonly File[]) => void;
  readonly control: RefObject<HTMLInputElement | null>;
}

function AddPictures({ onAdd, control }: AddPicturesProps) {
  return (
    <label className="button pictures-add">
      Foto's toevoegen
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
  if (total === 0) return "Voeg je eigen foto's toe en de muur vult zich ermee.";
  const waiting = total - hanging;
  const hangs = hanging === 1 ? "1 foto hangt" : `${hanging} foto's hangen`;
  if (waiting === 0) return `${hangs} aan de muur.`;
  const waits = waiting === 1 ? "1 wacht" : `${waiting} wachten`;
  return `${hangs} aan de muur, ${waits} op een lijst.`;
}

function inside(event: DragEvent<HTMLDivElement>): boolean {
  return event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget);
}
