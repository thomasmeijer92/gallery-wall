import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import { ShaderMaterial, Vector2, Vector3, Vector4 } from "three";

/** One soft edge of a shadow, in centimetres. */
export interface ShadowLayer {
  readonly shift: readonly [number, number];
  /** How much smaller the shadow is than the thing that casts it. */
  readonly inset: number;
  readonly blur: number;
  /** 1 is black. */
  readonly dark: number;
}

export type ShadowLayers = readonly [ShadowLayer, ShadowLayer?, ShadowLayer?];

interface SoftShadowProps {
  readonly width: number;
  readonly height: number;
  readonly radius?: number;
  readonly layers: ShadowLayers;
}

/** Half the width of a soft edge, compared with its blur. */
const SOFT = 1.6;
const NONE: ShadowLayer = { shift: [0, 0], inset: 0, blur: 1, dark: 0 };

const FRAGMENT = /* glsl */ `
uniform vec2 halfSize;
uniform float radius;
uniform vec4 edges[3];
uniform vec3 dark;
varying vec2 vAt;
float covered(vec4 edge, float strength) {
  vec2 size = halfSize - edge.z;
  float soft = edge.w * ${SOFT.toFixed(1)};
  float round = min(min(size.x, size.y), radius + edge.w);
  vec2 past = abs(vAt - edge.xy) - size + round;
  float away = length(max(past, 0.0)) + min(max(past.x, past.y), 0.0) - round;
  return strength * (1.0 - smoothstep(-soft, soft, away));
}
void main() {
  float open = 1.0;
  open *= 1.0 - covered(edges[0], dark.x);
  open *= 1.0 - covered(edges[1], dark.y);
  open *= 1.0 - covered(edges[2], dark.z);
  gl_FragColor = vec4(0.08, 0.055, 0.035, 1.0 - open);
}`;

/** How far the shadow goes on past the thing that casts it, so that its last soft edge is not cut off. */
function reachOf(layers: readonly ShadowLayer[]): number {
  return Math.max(...layers.map(({ shift, inset, blur }) => Math.max(...shift.map(Math.abs)) - inset + blur * SOFT));
}

/** The dark spot that something leaves on the surface it hangs or stands on. */
export function SoftShadow({ width, height, radius = 0, layers }: SoftShadowProps) {
  const [first, second = NONE, third = NONE] = layers;
  const invalidate = useThree((state) => state.invalidate);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          halfSize: { value: new Vector2() },
          radius: { value: 0 },
          edges: { value: [new Vector4(), new Vector4(), new Vector4()] },
          dark: { value: new Vector3() },
        },
        vertexShader:
          "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: FRAGMENT,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  useLayoutEffect(() => {
    const { halfSize, radius: corner, edges, dark } = material.uniforms;
    halfSize?.value.set(width / 2, height / 2);
    if (corner) corner.value = radius;
    [first, second, third].forEach(({ shift, inset, blur }, i) => edges?.value[i].set(...shift, inset, blur));
    dark?.value.set(first.dark, second.dark, third.dark);
    invalidate();
  }, [material, invalidate, width, height, radius, first, second, third]);
  useEffect(() => () => material.dispose(), [material]);
  const reach = reachOf([first, second, third]);
  return (
    <mesh material={material}>
      <planeGeometry args={[width + 2 * reach, height + 2 * reach]} />
    </mesh>
  );
}
