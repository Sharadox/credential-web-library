const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/**
 * Encodes bytes as base32 (RFC 4648), without its `=` padding unless asked: the form one-time password secrets take.
 *
 * @example
 * encodeBase32(new TextEncoder().encode("foo")); // "MZXW6"
 */
export function encodeBase32(bytes: Uint8Array, { padding = false }: { padding?: boolean } = {}): string {
  let text = "";
  let buffer = 0;
  let bits = 0;
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      text += ALPHABET[(buffer >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) text += ALPHABET[(buffer << (5 - bits)) & 31];
  if (padding) while (text.length % 8 !== 0) text += "=";
  return text;
}

/**
 * Decodes base32 (RFC 4648) as people paste it: lowercase, spaces, hyphens and missing or trailing `=` padding are
 * fine; any other character throws. Leftover bits at the end are dropped.
 *
 * @example
 * decodeBase32("mzxw 6==="); // the bytes of "foo"
 */
export function decodeBase32(text: string): Uint8Array {
  const clean = text.toUpperCase().replace(/[\s-]/g, "").replace(/=+$/, "");
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const character of clean) {
    const value = ALPHABET.indexOf(character);
    if (value === -1) throw new Error("not base32");
    buffer = ((buffer << 5) | value) & 0xfff;
    bits += 5;
    if (bits >= 8) {
      bytes.push((buffer >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(bytes);
}
