export type SizeClass = "small" | "medium" | "large";

interface Format {
  readonly short: number;
  readonly long: number;
  readonly sizeClass: SizeClass;
}

export const FORMATS = {
  "10x15": { short: 10, long: 15, sizeClass: "small" },
  "13x18": { short: 13, long: 18, sizeClass: "small" },
  "21x30": { short: 21, long: 30, sizeClass: "small" },
  "30x40": { short: 30, long: 40, sizeClass: "medium" },
  "40x50": { short: 40, long: 50, sizeClass: "medium" },
  "50x50": { short: 50, long: 50, sizeClass: "medium" },
  "50x70": { short: 50, long: 70, sizeClass: "large" },
  "61x91": { short: 61, long: 91, sizeClass: "large" },
  "70x100": { short: 70, long: 100, sizeClass: "large" },
} as const satisfies Record<string, Format>;

export type FormatId = keyof typeof FORMATS;

export const FORMAT_IDS = Object.keys(FORMATS).filter(isFormatId);

export const DEFAULT_FORMATS: readonly FormatId[] = [
  "13x18",
  "21x30",
  "30x40",
  "40x50",
  "50x50",
  "50x70",
  "70x100",
];

/** Whether a frame is so small that it fills a column only together with more of its size. */
export function needsCompany(format: FormatId): boolean {
  return FORMATS[format].sizeClass === "small";
}

/** The size that the user cannot switch off: a small one of their own, or else the last one that is on. */
export function fixedFormat(
  formats: readonly FormatId[],
  owned: { readonly format: FormatId; readonly count: number },
): FormatId | null {
  if (owned.count > 0 && needsCompany(owned.format)) return owned.format;
  return formats.length === 1 ? (formats[0] ?? null) : null;
}

/** The sizes to choose from after the user switches one on or off. */
export function switchFormat(
  formats: readonly FormatId[],
  format: FormatId,
  fixed: FormatId | null,
): readonly FormatId[] {
  const kept = formats.filter((other) => other !== format);
  if (kept.length === formats.length) return FORMAT_IDS.filter((other) => other === format || kept.includes(other));
  return kept.length > 0 ? kept : [fixed ?? format];
}

/** The size the way people write it, such as 50×70. */
export function nameOf(format: FormatId): string {
  return format.replace("x", "×");
}

export function isFormatId(value: unknown): value is FormatId {
  return typeof value === "string" && Object.hasOwn(FORMATS, value);
}
