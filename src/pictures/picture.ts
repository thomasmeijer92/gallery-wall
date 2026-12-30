/** A point in a picture, from 0 to 1 on each side. */
export interface Focus {
  readonly x: number;
  readonly y: number;
}

/** A picture of the user, ready to hang. The url is an object URL that lives as long as the picture does. */
export interface Picture {
  readonly id: string;
  readonly name: string;
  readonly url: string;
  readonly width: number;
  readonly height: number;
  /** The point that stays in view when the picture is cropped to a frame. */
  readonly focus: Focus;
}

/** A picture as it waits on this device between visits. The blob is a JPEG. */
export interface StoredPicture {
  readonly id: string;
  readonly name: string;
  readonly blob: Blob;
  readonly width: number;
  readonly height: number;
  readonly focus: Focus;
  readonly addedAt: number;
}

export function pictureFrom({ id, name, blob, width, height, focus }: StoredPicture): Picture {
  return { id, name, width, height, focus, url: URL.createObjectURL(blob) };
}

let made = 0;

/**
 * A name for a new picture, which no later picture on this device takes.
 * It asks nothing of crypto, which a page served over plain http does not have.
 */
export function freshPictureId(): string {
  made += 1;
  return `${Date.now().toString(36)}-${made.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Checks a record that came back from storage, which an older version of this tool may have written. */
export function isStoredPicture(value: unknown): value is StoredPicture {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "blob" in value &&
    value.blob instanceof Blob &&
    "width" in value &&
    isSide(value.width) &&
    "height" in value &&
    isSide(value.height) &&
    "addedAt" in value &&
    typeof value.addedAt === "number" &&
    "focus" in value &&
    isFocus(value.focus)
  );
}

function isFocus(value: unknown): value is Focus {
  return (
    typeof value === "object" &&
    value !== null &&
    "x" in value &&
    isShare(value.x) &&
    "y" in value &&
    isShare(value.y)
  );
}

function isSide(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isShare(value: unknown): value is number {
  return typeof value === "number" && value >= 0 && value <= 1;
}
