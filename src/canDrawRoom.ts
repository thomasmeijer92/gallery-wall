/** Whether this browser draws in 3D, which the room needs. */
export function canDrawRoom(demands?: WebGLContextAttributes): boolean {
  const context = document.createElement("canvas").getContext("webgl2", demands);
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context !== null;
}
