import {
  Color,
  DoubleSide,
  FrontSide,
  NeutralToneMapping,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector2,
  Vector3,
  Vector4,
  type DataArrayTexture,
  type IUniform,
  type Texture,
} from "three";
import type { Look } from "../design/design";
import { SLAT } from "../light/windowOpening";
import type { PaintName } from "./paint";

export type FinishName =
  | "wall"
  | "ceiling"
  | "paint"
  | "floor"
  | "beech"
  | "sheet"
  | "cabinet"
  | "windowFrame"
  | "blind"
  | "socket"
  | "cover"
  | "matchingCover"
  | "rug"
  | "boucle"
  | "steel"
  | "wicker";

export type SheetFinish = "curtain";

interface Finish {
  readonly paint: PaintName;
  /** How much a surface mirrors when you look straight at it. */
  readonly gloss: number;
  /** How much the reflection of the window spreads per centimetre. */
  readonly blur: number;
  /** Set for things that stand in the way of the sun. */
  readonly castsShadow?: boolean;
}

export const FINISHES: Record<FinishName, Finish> & Record<SheetFinish, Finish & { readonly twoSided: true }> = {
  wall: { paint: "plaster", gloss: 0.004, blur: 0.5 },
  ceiling: { paint: "plaster", gloss: 0, blur: 0.5 },
  paint: { paint: "plaster", gloss: 0.012, blur: 0.3 },
  floor: { paint: "oak", gloss: 0.03, blur: 0.16 },
  beech: { paint: "beech", gloss: 0.035, blur: 0.25, castsShadow: true },
  sheet: { paint: "cotton", gloss: 0, blur: 0.5, castsShadow: true },
  cabinet: { paint: "lacquer", gloss: 0.03, blur: 0.25, castsShadow: true },
  curtain: { paint: "linen", gloss: 0, blur: 0.5, twoSided: true, castsShadow: true },
  windowFrame: { paint: "plaster", gloss: 0.04, blur: 0.2 },
  blind: { paint: "plaster", gloss: 0.02, blur: 0.2 },
  socket: { paint: "plaster", gloss: 0.03, blur: 0.15 },
  cover: { paint: "linen", gloss: 0.01, blur: 0.4 },
  rug: { paint: "jute", gloss: 0, blur: 0.5 },
  boucle: { paint: "boucle", gloss: 0, blur: 0.5, castsShadow: true },
  steel: { paint: "plaster", gloss: 0.035, blur: 0.22, castsShadow: true },
  wicker: { paint: "wicker", gloss: 0, blur: 0.5 },
  matchingCover: { paint: "linen", gloss: 0, blur: 0.5, castsShadow: true },
};

/** The colour of every finish. White ones have their colour in the texture already. */
export function coloursFor({ wall, accent, curtain }: Look): Record<FinishName | SheetFinish, string> {
  return {
    wall,
    ceiling: "#f2f0ec",
    paint: "#f4f2ee",
    floor: "#ffffff",
    beech: "#ffffff",
    sheet: "#f7f5f0",
    cabinet: accent,
    curtain,
    windowFrame: "#34383a",
    blind: "#1d1d1e",
    socket: "#fbfaf8",
    cover: "#d08a66",
    rug: "#ffffff",
    boucle: "#e8dccb",
    steel: "#202021",
    wicker: "#ffffff",
    matchingCover: curtain,
  };
}

/** What every surface needs to know about the light. All materials share these. */
export interface Surroundings {
  readonly sunDirection: IUniform<Vector3>;
  readonly sunLight: IUniform<Vector3>;
  readonly skyLight: IUniform<Vector3>;
  readonly roomLight: IUniform<Vector3>;
  /** near, bottom, far, and top of the glass, and x of the plane it is in. */
  readonly glass: IUniform<Vector4>;
  readonly opening: IUniform<Vector4>;
  readonly glassAt: IUniform<number>;
  readonly post: IUniform<Vector2>;
  readonly rail: IUniform<Vector2>;
  readonly blind: IUniform<number>;
  readonly wallSize: IUniform<Vector2>;
  readonly wallLight: IUniform<DataArrayTexture | null>;
}

export function newSurroundings(): Surroundings {
  return {
    sunDirection: { value: new Vector3() },
    sunLight: { value: new Vector3() },
    skyLight: { value: new Vector3() },
    roomLight: { value: new Vector3() },
    glass: { value: new Vector4() },
    opening: { value: new Vector4() },
    glassAt: { value: 0 },
    post: { value: new Vector2() },
    rail: { value: new Vector2() },
    blind: { value: 0 },
    wallSize: { value: new Vector2(1, 1) },
    wallLight: { value: null },
  };
}

export const TONE_CURVE = NeutralToneMapping;

const VERTEX = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
#ifdef BAKED
attribute vec3 light;
centroid varying vec3 vLight;
#endif
varying vec3 vPlace;
centroid varying vec3 vFacing;
varying vec2 vUv;
void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
  #include <shadowmap_vertex>
  #ifdef BAKED
  vLight = light;
  #endif
  vPlace = worldPosition.xyz;
  vFacing = mat3(modelMatrix) * objectNormal;
  vUv = uv;
}`;

const FRAGMENT = /* glsl */ `
#define SHADOW_LOOKS 24
#define HIDDEN_PER_SLOPE ${(SLAT.depth / SLAT.every).toFixed(4)}
#include <common>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
precision highp sampler2DArray;
uniform vec3 colour;
uniform sampler2D paint;
uniform vec2 start;
uniform vec2 tile;
uniform float gloss;
uniform float blur;
uniform vec3 sunDirection;
uniform vec3 sunLight;
uniform vec3 skyLight;
uniform vec3 roomLight;
uniform vec4 glass;
uniform vec4 opening;
uniform float glassAt;
uniform vec2 post;
uniform vec2 rail;
uniform float blind;
uniform vec2 wallSize;
uniform sampler2DArray wallLight;
#ifdef BAKED
centroid varying vec3 vLight;
#endif
varying vec3 vPlace;
centroid varying vec3 vFacing;
varying vec2 vUv;

float band(float from, float to, float at, float soft) {
  return smoothstep(from - soft, from + soft, at) * (1.0 - smoothstep(to - soft, to + soft, at));
}

/** Share of a blurred ray that leaves the room through the window. */
float throughWindow(vec3 from, vec3 ray, float spread) {
  if (ray.x > -0.001) return 0.0;
  float far = (glassAt - from.x) / ray.x;
  vec2 at = (from + ray * far).zy;
  float soft = 0.2 + spread * far;
  float open = 1.0;
  if (from.x > 0.0) {
    vec2 first = (from - ray * from.x / ray.x).zy;
    open = band(opening.x, opening.z, first.x, soft) * band(opening.y - soft, opening.w, first.y, soft);
  }
  open *= band(glass.x, glass.z, at.x, soft) * band(glass.y, glass.w, at.y, soft);
  open *= 1.0 - band(post.x, post.y, at.x, soft);
  open *= 1.0 - band(post.y, glass.z, at.x, soft) * band(rail.x, rail.y, at.y, soft);
  float slats = max(0.0, 1.0 - abs(ray.y / ray.x) * HIDDEN_PER_SLOPE);
  return open * mix(1.0, slats, smoothstep(blind - soft, blind + soft, at.y));
}

/** Looks at the shadow map around the point, in the same places for every pixel. Places that differ leave grain. */
float sunShadow() {
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  DirectionalLightShadow map = directionalLightShadows[0];
  vec3 at = vDirectionalShadowCoord[0].xyz + vec3(0.0, 0.0, map.shadowBias);
  float open = 0.0;
  for (int i = 0; i < SHADOW_LOOKS; i++) {
    vec2 off = vogelDiskSample(i, SHADOW_LOOKS, 0.0) * map.shadowRadius / map.shadowMapSize;
    open += texture(directionalShadowMap[0], at + vec3(off, 0.0));
  }
  return open / float(SHADOW_LOOKS);
  #else
  return 1.0;
  #endif
}

vec3 lightOnWall(vec3 facing) {
  vec2 at = vPlace.xy / wallSize;
  vec3 share = facing * facing;
  return share.x * texture(wallLight, vec3(at, facing.x > 0.0 ? 1.0 : 0.0)).rgb
    + share.y * texture(wallLight, vec3(at, facing.y > 0.0 ? 3.0 : 2.0)).rgb
    + share.z * texture(wallLight, vec3(at, 4.0)).rgb;
}

/**
 * The neutral tone curve of three takes away the 4% of light that every glossy surface adds in its own materials.
 * These surfaces do not add it, so without this a colour would come out darker and more saturated than it was chosen.
 */
vec3 beforeCurve(vec3 colour) {
  float least = min(colour.r, min(colour.g, colour.b));
  return colour + (least < 0.04 ? sqrt(least / 6.25) - least : 0.04);
}

void main() {
  vec3 facing = normalize(vFacing) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 toEye = normalize(cameraPosition - vPlace);
  vec3 surface = colour * texture2D(paint, start + vUv / tile).rgb;
  #ifdef BAKED
  vec3 light = vLight;
  #else
  vec3 light = lightOnWall(facing);
  #endif
  float direct = max(dot(facing, sunDirection), 0.0);
  if (direct > 0.0) direct *= throughWindow(vPlace, sunDirection, 0.007);
  if (direct > 0.0) direct *= sunShadow();
  vec3 seen = surface * (light + sunLight * direct);
  float mirror = gloss + (1.0 - gloss) * pow(1.0 - max(dot(facing, toEye), 0.0), 5.0) * min(gloss * 9.0, 1.0);
  seen += mirror * (skyLight * throughWindow(vPlace, reflect(-toEye, facing), blur) + roomLight);
  gl_FragColor = vec4(beforeCurve(seen), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

interface SurfaceOptions extends Pick<Finish, "gloss" | "blur"> {
  readonly twoSided?: true;
  /** Multiplied with the texture. You can also set it later. */
  readonly colour?: string;
  readonly texture: Texture | null;
  /** Size of one tile of the texture, in the unit of the texture coordinates. */
  readonly tile: readonly [number, number];
  /** Where in the tile the surface starts, from 0 to 1. */
  readonly start?: readonly [number, number];
  readonly surroundings: Surroundings;
  /** Light that is known for every point, or light that follows from the place on the gallery wall. */
  readonly light: "baked" | "wall";
}

export function surfaceMaterial(options: SurfaceOptions) {
  const { colour = "#ffffff", texture, tile, start = [0, 0], gloss, blur, twoSided, surroundings, light } = options;
  return new ShaderMaterial({
    defines: light === "baked" ? { BAKED: "" } : {},
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.lights),
      colour: { value: new Color(colour) },
      paint: { value: texture },
      start: { value: new Vector2(...start) },
      tile: { value: new Vector2(...tile) },
      gloss: { value: gloss },
      blur: { value: blur },
      ...surroundings,
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    lights: true,
    side: twoSided ? DoubleSide : FrontSide,
  });
}
