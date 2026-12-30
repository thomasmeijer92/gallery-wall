import { flushSync, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { BufferAttribute, Color, DataArrayTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat } from "three";
import type { Room } from "../design/design";
import type { LightAnswer, LightQuestion } from "../light/bake";
import LightWorker from "../light/light.worker?worker&inline";
import { unit, type Triple } from "../light/triple";
import type { Surroundings } from "./finishes";
import { modelRoom, type RoomModel } from "./model";
import { glassOf, REVEAL } from "./window";

/** A morning in the south-east. */
const SUN = unit([-0.74, 0.4, 0.54]);
const FLOOR: Triple = [0.5, 0.37, 0.24];
const CEILING: Triple = [0.86, 0.85, 0.83];
const FURNITURE: Triple = [0.62, 0.6, 0.56];

/** Milliseconds without a change after which someone has made up their mind. */
const PAUSE = 120;

/** Points on the gallery wall where the light is known, for the frames that move over it. */
const GRID = { columns: 38, rows: 27, away: 1.4 };
const SIDES: readonly Triple[] = [
  [-1, 0, 0],
  [1, 0, 0],
  [0, -1, 0],
  [0, 1, 0],
  [0, 0, 1],
];

export interface LitRoom {
  readonly room: Room;
  readonly model: RoomModel;
}

/**
 * Builds the room and works out its daylight on another thread.
 * It keeps the room that was ready before until the new one has its light.
 */
export function useLitRoom(wantedRoom: Room, wantedWall: string, surroundings: Surroundings): LitRoom | null {
  const room = useRested(wantedRoom);
  const wallColour = useRested(wantedWall);
  const [lit, setLit] = useState<LitRoom | null>(null);
  const [hasFailed, setFailed] = useState(false);
  const invalidate = useThree((state) => state.invalidate);
  const model = useMemo(() => modelRoom(room), [room]);

  useEffect(() => {
    const worker = new LightWorker();
    worker.onmessage = ({ data }: MessageEvent<LightAnswer>) => {
      shine(data, model, room, surroundings);
      // At once, because a frame in between would show the new light on the old room.
      flushSync(() => setLit({ room, model }));
      invalidate();
    };
    worker.onerror = () => setFailed(true);
    worker.postMessage(questionFor(model, room, wallColour));
    return () => worker.terminate();
  }, [model, room, wallColour, surroundings, invalidate]);

  const shown = lit?.model;
  useEffect(() => () => shown?.surfaces.forEach(({ geometry }) => geometry.dispose()), [shown]);

  if (hasFailed) throw new Error("The daylight could not be worked out");
  return lit;
}

/** The value as soon as it stops changing, so that a drag does not build and light a room for every step. */
function useRested<Value extends Room | string>(value: Value): Value {
  const [rested, setRested] = useState(value);
  useEffect(() => {
    const pause = setTimeout(() => setRested(value), PAUSE);
    return () => clearTimeout(pause);
  }, [value]);
  return rested;
}

function questionFor(model: RoomModel, room: Room, wallColour: string): LightQuestion {
  const wall = new Color(wallColour);
  const grid = wallGrid(room);
  const everywhere = (name: "position" | "normal" | "openness") =>
    model.surfaces.map(({ geometry }) => geometry.getAttribute(name).array);
  const places = joined([...everywhere("position"), grid.places]);
  const first = places.length / 3 - grid.openness.length;
  const { columns, rows } = GRID;
  return {
    room: {
      size: [room.wallWidth, room.ceiling, room.depth],
      window: model.opening,
      sun: SUN,
      reflectance: { walls: [wall.r, wall.g, wall.b], floor: FLOOR, ceiling: CEILING, furniture: FURNITURE },
      furniture: model.furniture,
    },
    places: places.map((value, i) => (i % 3 === 2 ? Math.min(value, room.depth) : value)),
    normals: joined([...everywhere("normal"), grid.normals]),
    openness: joined([...everywhere("openness"), grid.openness]),
    sheets: [...model.sheets, ...SIDES.map((_, side) => ({ first: first + side * columns * rows, columns, rows }))],
    reference: { place: [room.wallWidth / 2, room.ceiling * 0.7, 0], normal: [0, 0, 1] },
  };
}

function shine({ light, sun, sky, room: indoors }: LightAnswer, model: RoomModel, room: Room, surroundings: Surroundings) {
  let at = 0;
  for (const { geometry } of model.surfaces) {
    const length = geometry.getAttribute("position").count * 3;
    const own = light.subarray(at, at + length);
    const known = geometry.getAttribute("light");
    if (known instanceof BufferAttribute) {
      known.copyArray(own);
      known.needsUpdate = true;
    } else {
      geometry.setAttribute("light", new BufferAttribute(own, 3));
    }
    at += length;
  }
  const { near, far, bottom, top, blind } = model.opening;
  const glass = glassOf(model.opening);
  surroundings.wallLight.value?.dispose();
  surroundings.wallLight.value = wallLightTexture(light.subarray(at));
  surroundings.wallSize.value.set(room.wallWidth, room.ceiling);
  surroundings.sunDirection.value.set(...SUN);
  surroundings.sunLight.value.set(...sun);
  surroundings.skyLight.value.set(...sky);
  surroundings.roomLight.value.set(...indoors);
  surroundings.opening.value.set(near, bottom, far, top);
  surroundings.glass.value.set(glass.near, glass.bottom, glass.far, glass.top);
  surroundings.post.value.set(...glass.post);
  surroundings.rail.value.set(...glass.rail);
  surroundings.blind.value = blind;
  surroundings.glassAt.value = -REVEAL;
}

function wallGrid({ wallWidth, ceiling }: Room) {
  const { columns, rows, away } = GRID;
  const spots = SIDES.flatMap((normal) =>
    Array.from({ length: columns * rows }, (_, i) => ({
      normal,
      place: [(((i % columns) + 0.5) / columns) * wallWidth, ((Math.floor(i / columns) + 0.5) / rows) * ceiling, away],
    })),
  );
  return {
    places: spots.flatMap(({ place }) => place),
    normals: spots.flatMap(({ normal }) => normal),
    openness: spots.map(() => 1),
  };
}

function wallLightTexture(light: Float32Array): DataArrayTexture {
  const { columns, rows } = GRID;
  const points = columns * rows * SIDES.length;
  const data = new Uint16Array(points * 4);
  for (let i = 0; i < points; i++) {
    for (let colour = 0; colour < 3; colour++) data[i * 4 + colour] = DataUtils.toHalfFloat(light[i * 3 + colour] ?? 0);
  }
  const texture = new DataArrayTexture(data, columns, rows, SIDES.length);
  texture.format = RGBAFormat;
  texture.type = HalfFloatType;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function joined(arrays: readonly ArrayLike<number>[]): Float32Array {
  const whole = new Float32Array(arrays.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const array of arrays) {
    whole.set(array, at);
    at += array.length;
  }
  return whole;
}
