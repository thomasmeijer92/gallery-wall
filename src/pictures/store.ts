import { isStoredPicture, type StoredPicture } from "./picture";

const DATABASE = "gallery-wall";
const SHELF = "pictures";

export interface PictureStore {
  readonly load: () => Promise<readonly StoredPicture[]>;
  /** Tells whether all of them are kept. */
  readonly keep: (pictures: readonly StoredPicture[]) => Promise<boolean>;
  readonly drop: (ids: readonly string[]) => Promise<void>;
}

/**
 * Keeps the pictures on this device between visits.
 * Every call ends well, also in a browser that allows no storage, so the tool still works for this visit.
 */
export function pictureStore(): PictureStore {
  let opening: Promise<IDBDatabase | null> | null = null;

  async function ask<Result>(
    mode: IDBTransactionMode,
    work: (shelf: IDBObjectStore) => IDBRequest<Result>,
  ): Promise<Result | null> {
    const database = await (opening ??= openDatabase());
    if (!database) return null;
    return new Promise<Result | null>((settle) => {
      try {
        const transaction = database.transaction(SHELF, mode);
        const request = work(transaction.objectStore(SHELF));
        transaction.oncomplete = () => settle(request.result);
        transaction.onabort = () => settle(null);
      } catch {
        settle(null);
      }
    });
  }

  return {
    async load() {
      const stored: unknown = await ask("readonly", (shelf) => shelf.getAll());
      const records: readonly unknown[] = Array.isArray(stored) ? stored : [];
      const pictures = records.filter(isStoredPicture).sort((a, b) => a.addedAt - b.addedAt);
      return Promise.all(pictures.map(withItsOwnBytes));
    },
    async keep(pictures) {
      const keys = await Promise.all(pictures.map((picture) => ask("readwrite", (shelf) => shelf.put(picture))));
      return keys.every((key) => key !== null);
    },
    async drop(ids) {
      await Promise.all(ids.map((id) => ask("readwrite", (shelf) => shelf.delete(id))));
    },
  };
}

/** Safari's engine throws the bytes of a picture away with its record, even while the page still holds the picture. */
async function withItsOwnBytes(picture: StoredPicture): Promise<StoredPicture> {
  const { blob } = picture;
  const bytes = await blob.arrayBuffer().catch(() => null);
  return bytes ? { ...picture, blob: new Blob([bytes], { type: blob.type }) } : picture;
}

function openDatabase(): Promise<IDBDatabase | null> {
  return new Promise((settle) => {
    if (typeof indexedDB === "undefined") return settle(null);
    try {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(SHELF, { keyPath: "id" });
      request.onsuccess = () => settle(request.result);
      request.onerror = () => settle(null);
      request.onblocked = () => settle(null);
    } catch {
      settle(null);
    }
  });
}
