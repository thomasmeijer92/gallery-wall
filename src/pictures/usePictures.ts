import { useEffect, useState } from "react";
import { keepDivision, keptDivision, type Division } from "./division";
import { pictureFrom, storedFrom, type Picture, type StoredPicture } from "./picture";
import { readPicture } from "./readPicture";
import { pictureStore } from "./store";

export interface Pictures {
  readonly pictures: readonly Picture[];
  /** The pictures above and the files that are still being read. */
  readonly expectedCount: number;
  readonly division: Division;
  /** How far the new files are. Both are 0 when there is nothing to read. */
  readonly reading: Progress;
  /** The names of the files that this browser could not open, until the message is closed. */
  readonly unreadable: readonly string[];
  /** False once this browser turned down a picture for the next visit. */
  readonly areKept: boolean;
  /** True while the last removal can be undone. */
  readonly canRestore: boolean;
  readonly add: (files: readonly File[]) => void;
  /** The second click of a double click belongs to the removal before it, so that both can be undone together. */
  readonly remove: (gone: readonly Picture[], isSecondClick?: boolean) => void;
  readonly restore: () => void;
  readonly divide: (next: Division) => void;
  readonly forgetUnreadable: () => void;
}

export interface Progress {
  readonly done: number;
  readonly total: number;
}

/** Holds the pictures of the visitor. They stay on this device, so they are no part of the design. */
export function usePictures(): Pictures {
  const [pictures, setPictures] = useState<readonly Picture[]>([]);
  const [beforeRemoval, setBeforeRemoval] = useState<readonly Picture[]>([]);
  const [division, setDivision] = useState(keptDivision);
  const [reading, setReading] = useState<Progress>({ done: 0, total: 0 });
  const [unreadable, setUnreadable] = useState<readonly string[]>([]);
  const [areKept, setAreKept] = useState(true);
  const [store] = useState(pictureStore);
  const removed = beforeRemoval.filter((picture) => !pictures.includes(picture));

  useEffect(() => {
    let wanted = true;
    void store.load().then((stored) => {
      const kept = stored.map(pictureFrom);
      if (wanted) setPictures((added) => [...kept, ...added]);
      else letGoOf(kept);
    });
    return () => {
      wanted = false;
    };
  }, [store]);

  const keep = async (stored: readonly StoredPicture[]) => {
    const areAllKept = await store.keep(stored);
    if (!areAllKept) setAreKept(false);
  };

  /** Reads one file at a time, so a stack of photos does not block the page, and hangs them all at once. */
  async function read(files: readonly File[]) {
    setReading(({ done, total }) => ({ done, total: total + files.length }));
    const fresh: Picture[] = [];
    const failed: string[] = [];
    for (const file of files) {
      const stored = await readPicture(file).catch(() => null);
      if (stored) {
        fresh.push(pictureFrom(stored));
        void keep([stored]);
      } else failed.push(file.name);
      setReading(({ done, total }) => ({ done: done + 1, total }));
    }
    setReading(({ done, total }) => ({ done: done - files.length, total: total - files.length }));
    setPictures((old) => [...old, ...fresh]);
    setUnreadable((old) => [...new Set([...old, ...failed])]);
  }

  return {
    pictures,
    expectedCount: pictures.length + reading.total,
    division,
    reading,
    unreadable,
    areKept,
    canRestore: removed.length > 0,
    add(files) {
      if (files.length > 0) void read(files);
    },
    remove(gone, isSecondClick = false) {
      const isNew = (picture: Picture) => !beforeRemoval.includes(picture);
      if (!isSecondClick) letGoOf(removed);
      setBeforeRemoval(isSecondClick ? [...beforeRemoval, ...pictures.filter(isNew)] : pictures);
      setPictures((old) => old.filter((picture) => !gone.includes(picture)));
      void store.drop(gone.map(({ id }) => id));
    },
    restore() {
      setPictures((old) => [...beforeRemoval, ...old.filter((picture) => !beforeRemoval.includes(picture))]);
      setBeforeRemoval([]);
      void keep(removed.map(storedFrom));
    },
    divide(next) {
      setDivision(next);
      keepDivision(next);
    },
    forgetUnreadable: () => setUnreadable([]),
  };
}

/** Frees the memory behind the object URLs, which the browser holds until the page closes. */
function letGoOf(pictures: readonly Picture[]): void {
  for (const { url } of pictures) URL.revokeObjectURL(url);
}
