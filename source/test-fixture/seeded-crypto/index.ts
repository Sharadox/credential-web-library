/** A deterministic stand-in for WebCrypto's `getRandomValues` (xorshift32), so statistical tests never flake. */
export const seededCrypto = (seed: number) => {
  let state = seed >>> 0 || 1;
  const next = () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state;
  };
  return {
    getRandomValues: <Array extends ArrayBufferView | null>(array: Array): Array => {
      const view = array as unknown as Uint32Array;
      for (let index = 0; index < view.length; index += 1) view[index] = next();
      return array;
    },
  } as Crypto;
};

/** A source that hands out the given 32-bit values in order. */
export const scriptedCrypto = (values: number[]) => {
  const queue = [...values];
  return {
    getRandomValues: <Array extends ArrayBufferView | null>(array: Array): Array => {
      const view = array as unknown as Uint32Array;
      for (let index = 0; index < view.length; index += 1) view[index] = queue.shift()!;
      return array;
    },
  } as Crypto;
};

/** Pearson's chi-square statistic of counts against an even spread. */
export const chiSquare = (counts: number[]) => {
  const total = counts.reduce((sum, count) => sum + count, 0);
  const expected = total / counts.length;
  return counts.reduce((sum, count) => sum + (count - expected) ** 2 / expected, 0);
};
