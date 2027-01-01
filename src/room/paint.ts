import {
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  WebGLRenderTarget,
  type Texture,
  type WebGLRenderer,
} from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

export type PaintName = "oak" | "beech" | "linen" | "cotton" | "boucle" | "jute" | "wicker" | "plaster" | "lacquer";

interface Paint {
  /** Centimetres that one tile covers. */
  readonly tile: readonly [number, number];
  readonly pixels: readonly [number, number];
  /** GLSL that turns `at`, a place in centimetres, into `tint`, a linear colour. */
  readonly glsl: string;
}

const NOISE = /* glsl */ `
uvec2 stir(uvec2 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u;
  v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u;
  v.y += v.x * 1664525u;
  return v ^ (v >> 16u);
}
float dice(vec2 cell) {
  return float(stir(uvec2(ivec2(floor(cell)) + 40000)).x) / 4294967295.0;
}
float noise(vec2 at) {
  vec2 cell = floor(at);
  vec2 f = at - cell;
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(dice(cell), dice(cell + vec2(1, 0)), f.x),
    mix(dice(cell + vec2(0, 1)), dice(cell + vec2(1, 1)), f.x),
    f.y
  );
}
float layered(vec2 at) {
  return noise(at) * 0.5 + noise(at * 2.1 + 17.0) * 0.3 + noise(at * 4.3 + 41.0) * 0.2;
}
/** Growth rings of a trunk that a saw has cut through almost lengthwise. */
float rings(vec2 at, float middle, float deep, float lean, float every) {
  float wobble = (layered(vec2(at.x / 42.0, at.y / 9.0)) - 0.5) * 3.4;
  float across = at.y - middle + wobble * 0.5;
  float down = deep + lean * at.x + wobble;
  return sqrt(across * across + down * down) / every;
}`;

const PAINTS: Record<PaintName, Paint> = {
  oak: {
    tile: [360, 168],
    pixels: [2048, 1024],
    glsl: /* glsl */ `
      float row = floor(at.y / 21.0);
      float v = at.y - row * 21.0;
      float u = mod(at.x - dice(vec2(row, 3.0)) * 360.0, 360.0);
      float plank = row * 2.0 + step(180.0, u);
      u = mod(u, 180.0);
      vec2 own = vec2(dice(vec2(plank, 11.0)), dice(vec2(plank, 12.0))) * 900.0;
      vec2 on = vec2(u, v) + own;
      vec2 knot = vec2(20.0 + 140.0 * dice(vec2(plank, 21.0)), 4.0 + 13.0 * dice(vec2(plank, 22.0)));
      vec2 off = (vec2(u, v) - knot) / vec2(2.6, 1.0);
      float near = exp(-dot(off, off) / 5.0) * step(0.35, dice(vec2(plank, 23.0)));
      float ring = rings(vec2(u, v) + vec2(0.0, near * 3.0 * sign(off.y)), 10.5 + (dice(vec2(plank, 13.0)) - 0.5) * 12.0,
        2.0 + dice(vec2(plank, 14.0)) * 7.0, (dice(vec2(plank, 15.0)) - 0.5) * 0.09, 0.95);
      float late = pow(fract(ring), 2.5) * 0.7;
      float streak = noise(vec2(on.x / 26.0, on.y * 2.3)) * 0.55 + noise(vec2(on.x / 7.0, on.y * 7.0)) * 0.45;
      float pore = smoothstep(0.68, 0.86, noise(vec2(on.x / 1.9, on.y * 11.0)));
      tint = mix(vec3(0.61, 0.495, 0.36), vec3(0.45, 0.342, 0.232), late * 0.55 + (streak - 0.5) * 0.7);
      tint *= 0.93 + 0.14 * dice(vec2(plank, 16.0)) - pore * 0.09;
      tint *= mix(vec3(1.0), vec3(1.03, 1.0, 0.95), dice(vec2(plank, 17.0)));
      tint = mix(tint, vec3(0.12, 0.07, 0.04), smoothstep(1.15, 0.25, length(off)) * step(0.35, dice(vec2(plank, 23.0))) * 0.72);
      float seam = min(min(v, 21.0 - v), min(u, 180.0 - u) * 1.4);
      tint *= 1.0 - 0.58 * smoothstep(0.32, 0.04, seam);`,
  },
  beech: {
    tile: [256, 64],
    pixels: [2048, 512],
    glsl: /* glsl */ `
      float ring = rings(at, 32.0, 6.0, 0.03, 1.5);
      float streak = noise(vec2(at.x / 18.0, at.y * 1.7)) * 0.6 + noise(vec2(at.x / 5.0, at.y * 5.0)) * 0.4;
      float fleck = smoothstep(0.7, 0.86, noise(vec2(at.x * 1.1, at.y * 7.0)));
      tint = mix(vec3(0.66, 0.46, 0.285), vec3(0.55, 0.36, 0.205), pow(fract(ring), 2.0) * 0.45 + (streak - 0.5) * 0.7);
      tint *= 1.0 - fleck * 0.1;`,
  },
  linen: {
    tile: [48, 48],
    pixels: [1024, 1024],
    glsl: /* glsl */ `
      float weft = noise(vec2(at.x * 0.9, at.y * 9.0)) * 0.6 + noise(vec2(at.x * 3.0, at.y * 14.0)) * 0.4;
      float warp = noise(vec2(at.x * 9.0, at.y * 0.9) + 90.0) * 0.6 + noise(vec2(at.x * 14.0, at.y * 3.0) + 60.0) * 0.4;
      float slub = smoothstep(0.7, 0.9, noise(vec2(at.x * 0.9, at.y * 7.0) + 31.0)) + smoothstep(0.7, 0.9, noise(vec2(at.x * 7.0, at.y * 0.6) + 77.0));
      tint = vec3(0.8 + 0.3 * (weft * 0.4 + warp * 0.6)) * (1.0 - 0.09 * min(slub, 1.0));`,
  },
  cotton: {
    tile: [64, 64],
    pixels: [512, 512],
    glsl: /* glsl */ `tint = vec3(0.95 + 0.05 * noise(at * 3.0)) * (0.985 + 0.03 * (layered(at / 9.0) - 0.5));`,
  },
  /** Loops of yarn that lie close together, each in its own place. */
  boucle: {
    tile: [64, 64],
    pixels: [1024, 1024],
    glsl: /* glsl */ `
      vec2 bent = at / 0.8 + 0.9 * vec2(noise(at * 0.9), noise(at * 0.9 + 50.0));
      float away = 1.0;
      for (int i = 0; i < 9; i++) {
        vec2 loop = floor(bent) + vec2(i % 3, i / 3) - 1.0;
        away = min(away, length(bent - loop - 0.2 - 0.6 * vec2(dice(loop), dice(loop + 200.0))));
      }
      tint = vec3(0.76 + 0.24 * smoothstep(0.85, 0.2, away)) * (0.95 + 0.1 * layered(at / 6.0));`,
  },
  /** Braids that wind around the corner of the tile, which lies in the middle of the rug. */
  jute: {
    tile: [180, 180],
    pixels: [1024, 1024],
    glsl: /* glsl */ `
      vec2 from = at - tile * step(tile * 0.5, at);
      float away = length(from) + 0.5 * (layered(from / 11.0) - 0.5);
      float braid = floor(away / 1.9);
      float beside = fract(away / 1.9) - 0.5;
      float strands = max(1.0, floor((braid + 0.5) * 1.9 * 6.2832 / 2.2));
      float along = (atan(from.y, from.x) / 6.2832 + 0.5) * strands + abs(beside) * 1.3 + 0.5 * mod(braid, 2.0);
      float strand = smoothstep(0.5, 0.18, abs(fract(along) - 0.5));
      float groove = smoothstep(0.5, 0.3, abs(beside));
      float fibre = noise(from * 5.0) * 0.6 + noise(from * 2.3 + 9.0) * 0.4;
      tint = mix(vec3(0.27, 0.175, 0.095), vec3(0.6, 0.44, 0.27), groove * (0.55 + 0.45 * strand));
      tint *= 0.82 + 0.36 * fibre;
      tint *= 0.9 + 0.2 * dice(vec2(braid, floor(along) + 300.0));`,
  },
  /** Upright canes, with rows of thinner ones woven through them at the top, halfway, and at the rim. */
  wicker: {
    tile: [32, 32],
    pixels: [1024, 1024],
    glsl: /* glsl */ `
      float cane = at.x / 2.0;
      float row = floor(at.y / 0.55);
      float over = cos(3.14159 * (cane + row));
      float strand = 1.0 - pow(abs(fract(at.y / 0.55) - 0.5) * 2.0, 2.0);
      vec3 weave = vec3(0.42, 0.235, 0.112) * (0.3 + 0.7 * strand) * (0.66 + 0.34 * over);
      weave *= 0.7 + 0.6 * dice(vec2(mod(row, 58.0), floor(mod(cane + row, 16.0) / 2.0)));
      float stick = 1.0 - smoothstep(0.17, 0.3, abs(fract(cane) - 0.5));
      vec3 open = mix(vec3(0.028, 0.016, 0.009), vec3(0.31, 0.165, 0.076) * (0.7 + 0.6 * dice(vec2(floor(cane), 90.0))), stick);
      float woven = step(at.y, 3.3) + step(9.35, at.y) * step(at.y, 12.1) + step(17.6, at.y);
      tint = mix(open, weave, woven) * (0.85 + 0.3 * noise(at * 3.0));`,
  },
  plaster: {
    tile: [128, 128],
    pixels: [1024, 1024],
    glsl: /* glsl */ `tint = vec3(1.0 + 0.045 * (layered(at * 0.9) - 0.5) + 0.03 * (layered(at / 14.0) - 0.5) + 0.03 * (noise(at * 4.0) - 0.5));`,
  },
  lacquer: {
    tile: [128, 64],
    pixels: [1024, 512],
    glsl: /* glsl */ `
      float ring = rings(at, 20.0, 4.0, 0.05, 1.3);
      float grain = noise(vec2(at.x / 14.0, at.y * 1.4)) * 0.6 + noise(vec2(at.x / 4.0, at.y * 5.0)) * 0.4;
      tint = vec3(0.98 + 0.07 * (grain - 0.5) - 0.045 * pow(fract(ring), 3.0));`,
  },
};

export function tileOf(name: PaintName): readonly [number, number] {
  return PAINTS[name].tile;
}

/** Lets the graphics card draw every surface texture once. */
export function paintTextures(renderer: WebGLRenderer): Record<PaintName, Texture> {
  const drawn = (name: PaintName) => paint(renderer, PAINTS[name]);
  return {
    oak: drawn("oak"),
    beech: drawn("beech"),
    linen: drawn("linen"),
    cotton: drawn("cotton"),
    boucle: drawn("boucle"),
    jute: drawn("jute"),
    wicker: drawn("wicker"),
    plaster: drawn("plaster"),
    lacquer: drawn("lacquer"),
  };
}

function paint(renderer: WebGLRenderer, { tile, pixels, glsl }: Paint): Texture {
  const [width, height] = pixels;
  const target = new WebGLRenderTarget(width, height, {
    colorSpace: SRGBColorSpace,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    wrapS: RepeatWrapping,
    wrapT: RepeatWrapping,
    anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
    depthBuffer: false,
  });
  const material = new ShaderMaterial({
    uniforms: { tile: { value: new Vector2(...tile) } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `precision highp int;\nuniform vec2 tile;\nvarying vec2 vUv;\n${NOISE}\nvoid main() {\n  vec2 at = vUv * tile;\n  vec3 tint;\n${glsl}\n  gl_FragColor = vec4(clamp(tint, 0.0, 1.0), 1.0);\n}`,
    toneMapped: false,
    depthTest: false,
  });
  const quad = new FullScreenQuad(material);
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  quad.render(renderer);
  renderer.setRenderTarget(before);
  quad.dispose();
  material.dispose();
  return target.texture;
}
