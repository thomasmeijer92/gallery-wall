import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { ShaderMaterial, type DirectionalLight } from "three";
import type { Room } from "../design/design";
import type { Surroundings } from "./finishes";

interface OutdoorsProps {
  readonly room: Room;
  readonly surroundings: Surroundings;
}

const SUN_DISTANCE = 600;
const GARDEN = { wide: 1400, high: 1500, x: -160, y: 120, z: 100 };
/** How far the garden outside the window goes on behind the gallery wall. */
export const GARDEN_BEHIND_WALL = GARDEN.wide / 2 - GARDEN.z;

/** The sun, and a bright garden that is out of focus. */
export function Outdoors({ room, surroundings }: OutdoorsProps) {
  const { wallWidth, ceiling, depth } = room;
  const sun = useRef<DirectionalLight>(null);
  const reach = Math.hypot(wallWidth, ceiling, depth) / 2;

  useLayoutEffect(() => {
    if (!sun.current) return;
    const { target, position } = sun.current;
    target.position.set(wallWidth / 2, ceiling / 2, depth / 2);
    position.copy(target.position).addScaledVector(surroundings.sunDirection.value, SUN_DISTANCE);
    target.updateMatrixWorld();
  }, [wallWidth, ceiling, depth, surroundings]);

  const garden = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { skyLight: surroundings.skyLight },
        vertexShader: GARDEN_VERTEX,
        fragmentShader: GARDEN_FRAGMENT,
      }),
    [surroundings],
  );
  useEffect(() => () => garden.dispose(), [garden]);

  return (
    <>
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={3.8}
        shadow-bias={-0.0006}
        shadow-normalBias={0.35}
      >
        <orthographicCamera
          key={reach}
          attach="shadow-camera"
          args={[-reach, reach, reach, -reach, 10, SUN_DISTANCE + 2 * reach]}
        />
      </directionalLight>
      <mesh position={[GARDEN.x, GARDEN.y, GARDEN.z]} rotation-y={Math.PI / 2} material={garden}>
        <planeGeometry args={[GARDEN.wide, GARDEN.high]} />
      </mesh>
    </>
  );
}

const GARDEN_VERTEX = /* glsl */ `
varying vec3 vPlace;
void main() {
  vPlace = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const GARDEN_FRAGMENT = /* glsl */ `
uniform vec3 skyLight;
varying vec3 vPlace;
void main() {
  float leaves = 0.5 + 0.25 * sin(vPlace.x * 0.043 + 1.0) + 0.25 * sin(vPlace.x * 0.019 + vPlace.y * 0.03);
  float height = smoothstep(-60.0 + leaves * 40.0, 60.0 + leaves * 60.0, vPlace.y);
  vec3 garden = mix(vec3(0.6, 0.64, 0.52), vec3(0.8, 0.83, 0.72), leaves);
  gl_FragColor = vec4(skyLight * mix(garden, vec3(1.3), height), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
