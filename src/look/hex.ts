const HEX = /^#?(?<digits>[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Reads a colour code the way people copy it from a tin of paint: with or without #, three digits or six. */
export function hexFrom(text: string): string | null {
  const digits = HEX.exec(text.trim())?.groups?.["digits"];
  if (digits === undefined) return null;
  const six = digits.length === 3 ? [...digits].map((digit) => `${digit}${digit}`).join("") : digits;
  return `#${six.toLowerCase()}`;
}
