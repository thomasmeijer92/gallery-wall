import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import type { Room } from "../design/design";
import { composePhoto } from "./photo";

const NEAR = 20;
/** The garden outside the window goes on this far behind the gallery wall. */
const BEHIND_WALL = 600;

/** Looks straight at the gallery wall, so that the frames keep their shape while the rest of the room gets depth. */
export function PhotoCamera({ room }: { readonly room: Room }) {
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const aspect = useThree((state) => state.size.width / state.size.height);

  useLayoutEffect(() => {
    const { eye, left, right, bottom, top } = composePhoto(room, aspect);
    const [x, y, distance] = eye;
    const scale = NEAR / distance;
    camera.position.set(x, y, distance);
    camera.projectionMatrix.makePerspective(
      (left - x) * scale,
      (right - x) * scale,
      (top - y) * scale,
      (bottom - y) * scale,
      NEAR,
      distance + BEHIND_WALL,
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    invalidate();
  }, [camera, invalidate, room, aspect]);

  return null;
}
