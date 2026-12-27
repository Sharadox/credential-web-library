const RANGE = 2 ** 32;

/**
 * An unbiased random whole number from 0 to `count - 1`, by rejection sampling over 32-bit values from WebCrypto (a
 * plain modulo would make the low numbers more likely whenever `count` doesn't divide 2^32).
 *
 * @example
 * randomIndex(26); // 0 to 25, each as likely
 */
export function randomIndex(count: number, { crypto = globalThis.crypto }: { crypto?: Crypto } = {}): number {
  if (!Number.isInteger(count) || count < 1 || count > RANGE) throw new RangeError("count out of range");
  const limit = RANGE - (RANGE % count);
  const value = new Uint32Array(1);
  do crypto.getRandomValues(value);
  while (value[0]! >= limit);
  return value[0]! % count;
}
