import { useEffect, useState } from "react";
import { pictureFrom, type Picture } from "./picture";
import { readPictures } from "./readPictures";
import { pictureStore } from "./store";

export interface Pictures {
  readonly pictures: readonly Picture[];
  /** Changes the division over the frames without touching the layout. */
  readonly seed: number;
  readonly isReading: boolean;
  /** The names of the files that this browser could not open, until the message is closed. */
  readonly unreadable: readonly string[];
  /** False once this browser turned down a picture for the next visit. */
  readonly areKept: boolean;
  readonly add: (files: readonly File[]) => void;
  readonly remove: (id: string) => void;
  readonly removeAll: () => void;
  readonly divideAgain: () => void;
  readonly forgetUnreadable: () => void;
}

/** Holds the pictures of the visitor. They stay on this device, so they are no part of the design. */
export function usePictures(): Pictures {
  const [pictures, setPictures] = useState<readonly Picture[]>([]);
  const [seed, setSeed] = useState(1);
  const [reading, setReading] = useState(0);
  const [unreadable, setUnreadable] = useState<readonly string[]>([]);
  const [areKept, setAreKept] = useState(true);
  const [store] = useState(pictureStore);

  useEffect(() => {
    let wanted = true;
    void store.load().then((stored) => {
      const kept = stored.map(pictureFrom);
      if (wanted) setPictures((added) => [...kept, ...added]);
      else forget(kept);
    });
    return () => {
      wanted = false;
    };
  }, [store]);

  useEffect(() => {
    window.addEventListener("dragover", turnAwayFiles);
    return () => window.removeEventListener("dragover", turnAwayFiles);
  }, []);

  return {
    pictures,
    seed,
    isReading: reading > 0,
    unreadable,
    areKept,
    add(files) {
      if (files.length === 0) return;
      setReading((busy) => busy + 1);
      void readPictures(files).then(({ pictures: read, unreadable: names }) => {
        const fresh = read.map(pictureFrom);
        setPictures((old) => [...old, ...fresh]);
        setUnreadable((old) => [...new Set([...old, ...names])]);
        setReading((busy) => busy - 1);
        void store.keep(read).then((isDone) => setAreKept((old) => old && isDone));
      });
    },
    remove(id) {
      setPictures((old) => old.filter((picture) => picture.id !== id));
      forget(pictures.filter((picture) => picture.id === id));
      void store.drop([id]);
    },
    removeAll() {
      setPictures([]);
      forget(pictures);
      void store.drop(pictures.map(({ id }) => id));
    },
    divideAgain: () => setSeed((old) => old + 1),
    forgetUnreadable: () => setUnreadable([]),
  };
}

/** A browser opens a file that lands next to the place for photos, and leaves the page for it. */
function turnAwayFiles(event: DragEvent): void {
  if (event.defaultPrevented || !event.dataTransfer?.types.includes("Files")) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "none";
}

/** Lets go of the memory behind the object URLs, which the browser holds until the page closes. */
function forget(pictures: readonly Picture[]): void {
  for (const { url } of pictures) URL.revokeObjectURL(url);
}
