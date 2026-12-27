import type {
  PasswordStrength,
  PasswordStrengthEstimate,
} from "@sharadox/credential-web-library/password-strength/type";

const SETS: [RegExp, number][] = [
  [/[a-z]/, 26],
  [/[A-Z]/, 26],
  [/[0-9]/, 10],
  [/[\x20-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e]/, 33],
  [/[^\x20-\x7e]/, 100],
];

const RATINGS: [number, PasswordStrength][] = [
  [28, "very-weak"],
  [40, "weak"],
  [60, "fair"],
  [90, "strong"],
];

/**
 * An estimate, nothing more, of how strong a typed password is: each character counts log2 of the size of the sets
 * the password draws from (lowercase 26, uppercase 26, digits 10, ASCII symbols and space 33, anything else 100),
 * except a repeat or a step from the character before (`aa`, `ab`, `ba`), which counts 1 bit. Words and patterns
 * aren't recognized, so a dictionary word rates higher than it should. Under 28 bits is very weak, under 40 weak,
 * under 60 fair, under 90 strong, then very strong.
 *
 * @example
 * estimatePasswordStrength("password"); // { entropy: 37.6, strength: "weak" }
 */
export function estimatePasswordStrength(password: string): PasswordStrengthEstimate {
  const characters = [...password];
  const pool = SETS.reduce((size, [pattern, count]) => size + (pattern.test(password) ? count : 0), 0);
  let entropy = 0;
  characters.forEach((character, index) => {
    const previous = index === 0 ? undefined : characters[index - 1]!.codePointAt(0)!;
    const current = character.codePointAt(0)!;
    entropy += previous !== undefined && Math.abs(current - previous) <= 1 ? 1 : Math.log2(pool);
  });
  return { entropy, strength: rateEntropy(entropy) };
}

/**
 * The rating of an entropy in bits, with `estimatePasswordStrength`'s limits: for a generated password, whose exact
 * entropy `passwordEntropy` or `passphraseEntropy` gives.
 *
 * @example
 * rateEntropy(passwordEntropy({ length: 20 })); // "very-strong"
 */
export function rateEntropy(entropy: number): PasswordStrength {
  return RATINGS.find(([limit]) => entropy < limit)?.[1] ?? "very-strong";
}
