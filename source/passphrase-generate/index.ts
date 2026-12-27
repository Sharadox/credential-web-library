import { wordlist } from "@scure/bip39/wordlists/english.js";
import { randomIndex } from "@sharadox/credential-web-library/random-index";
import type { PassphraseOptions } from "@sharadox/credential-web-library/passphrase-generate/type";

/**
 * A random passphrase from BIP-39's English list of 2048 words (11 bits each), drawn without bias from WebCrypto.
 * Throws a `RangeError` for a word count outside 3 to 20.
 *
 * @example
 * generatePassphrase(); // "orbit-kitten-lava-wise-sugar"
 * generatePassphrase({ words: 4, separator: " ", capitalize: true, digit: true }); // "Orbit Kitten7 Lava Wise"
 */
export function generatePassphrase(
  { words = 5, separator = "-", capitalize = false, digit = false }: PassphraseOptions = {},
  { crypto }: { crypto?: Crypto } = {},
): string {
  if (!Number.isInteger(words) || words < 3 || words > 20) throw new RangeError("word count out of range");
  const chosen = Array.from({ length: words }, () => {
    const word = wordlist[randomIndex(wordlist.length, { crypto })]!;
    return capitalize ? word[0]!.toUpperCase() + word.slice(1) : word;
  });
  if (digit) chosen[randomIndex(words, { crypto })] += String(randomIndex(10, { crypto }));
  return chosen.join(separator);
}

/**
 * The entropy in bits of `generatePassphrase` with these settings: 11 a word, plus log2(10 × words) for the digit.
 * Capitals and the separator add none.
 *
 * @example
 * passphraseEntropy({ words: 6 }); // 66
 */
export function passphraseEntropy({ words = 5, digit = false }: PassphraseOptions = {}): number {
  return words * Math.log2(wordlist.length) + (digit ? Math.log2(10 * words) : 0);
}
