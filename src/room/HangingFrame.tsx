import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Color, MathUtils, type Group, type Texture } from "three";
import type { PlacedFrame } from "../layout/solve";
import { isWood, PLAIN_WOOD } from "../look/colours";
import { FACE_WIDTH, reliefOf, type EdgeStyle } from "../look/contour";
import type { Outfit } from "../look/dress";
import { surfaceMaterial, type Surroundings } from "./finishes";
import { depthOf, frameGeometry, LIP } from "./frameGeometry";
import { motifTexture } from "./motifTexture";
import { tileOf, type PaintName } from "./paint";
import { SoftShadow, type ShadowLayer } from "./SoftShadow";

interface HangingFrameProps {
  readonly frame: PlacedFrame;
  /** From the left corner of the wall to the left side of the whole block. */
  readonly fromLeft: number;
  readonly outfit: Outfit;
  readonly textures: Record<PaintName, Texture>;
  readonly surroundings: Surroundings;
}

export function HangingFrame({ frame, fromLeft, outfit, textures, surroundings }: HangingFrameProps) {
  const { colour, edge, motif, paper } = outfit;
  const { width, height } = frame;
  const face = FACE_WIDTH[edge];
  const sheet = { width: width - 2 * face, height: height - 2 * face };
  const depth = depthOf(width, height);
  const middle = fromLeft + frame.x + width / 2;
  const shadow = useMemo(() => shadowOf(depth, middle, edge), [depth, middle, edge]);

  const wood = useMemo(() => {
    const paint = isWood(colour) ? "beech" : "lacquer";
    const material = surfaceMaterial({
      colour,
      texture: textures[paint],
      tile: tileOf(paint),
      gloss: 0.035,
      blur: 0.3,
      surroundings,
      light: "wall",
    });
    if (paint === "beech") stain(material.uniforms["colour"]?.value, colour);
    return material;
  }, [colour, textures, surroundings]);

  const picture = useMemo(() => {
    const texture = motifTexture(motif, paper, sheet.width, sheet.height);
    return surfaceMaterial({ colour: "#ffffff", texture, tile: [1, 1], gloss: 0.035, blur: 0.07, surroundings, light: "wall" });
  }, [motif, paper, sheet.width, sheet.height, surroundings]);

  useEffect(() => () => wood.dispose(), [wood]);
  useEffect(
    () => () => {
      picture.uniforms["paint"]?.value.dispose();
      picture.dispose();
    },
    [picture],
  );

  return (
    <group ref={useGlide(frame.x + width / 2, frame.y + height / 2)}>
      <group position-z={0.08}>
        <SoftShadow width={width} height={height} layers={shadow} />
      </group>
      <mesh geometry={frameGeometry(width, height, edge)} material={wood} castShadow receiveShadow />
      <mesh position-z={depth - LIP} material={picture} receiveShadow>
        <planeGeometry args={[sheet.width, sheet.height]} />
      </mesh>
    </group>
  );
}

/** The wood texture has the colour of plain wood already, so only the difference with it is left as a stain. */
function stain(tint: Color, colour: string) {
  const plain = new Color(PLAIN_WOOD);
  tint.set(colour);
  tint.setRGB(tint.r / plain.r, tint.g / plain.g, tint.b / plain.b);
}

/** Window light throws a longer shadow further from the window. The valleys of a wavy edge let some light through. */
function shadowOf(depth: number, fromWindow: number, edge: EdgeStyle): readonly ShadowLayer[] {
  const reach = depth * (0.35 + fromWindow / 150);
  const valley = reliefOf(edge) * 0.6;
  return [
    { shift: [0.2, -0.25], inset: valley, blur: 0.45 + valley * 0.5, dark: 0.42 },
    { shift: [reach * 0.45, -0.5], inset: 0.2 + valley, blur: 0.6 + reach * 0.35, dark: 0.32 },
    { shift: [reach * 1.1, -1.1], inset: 0.8, blur: 2 + reach * 0.9, dark: 0.26 },
  ];
}

const SPEED = 13;
const CLOSE_ENOUGH = 0.02;
const START_SCALE = 0.86;

const prefersStill = matchMedia("(prefers-reduced-motion: reduce)");

/** Moves a group to its new place when the layout changes. It starts at its first place, a little smaller. */
function useGlide(x: number, y: number) {
  const group = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    group.current?.position.set(x, y, 0);
    group.current?.scale.setScalar(prefersStill.matches ? 1 : START_SCALE);
  }, []);

  useLayoutEffect(() => invalidate(), [x, y, invalidate]);

  useFrame((_, delta) => {
    if (!group.current) return;
    const { position, scale } = group.current;
    const away = Math.max(Math.abs(position.x - x), Math.abs(position.y - y), Math.abs(scale.x - 1) * 50);
    if (away === 0) return;
    if (away < CLOSE_ENOUGH || prefersStill.matches) {
      position.set(x, y, 0);
      scale.setScalar(1);
    } else {
      const step = Math.min(delta, 0.05);
      position.set(MathUtils.damp(position.x, x, SPEED, step), MathUtils.damp(position.y, y, SPEED, step), 0);
      scale.setScalar(MathUtils.damp(scale.x, 1, SPEED, step));
    }
    invalidate();
  });

  return group;
}
