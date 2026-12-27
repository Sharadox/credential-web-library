import { randomIndex } from "@sharadox/credential-web-library/random-index";
import type { PasswordOptions } from "@sharadox/credential-web-library/password-generate/type";

/** The lowercase letters. */
export const LOWERCASE = "abcdefghijklmnopqrstuvwxyz";
/** The uppercase letters. */
export const UPPERCASE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** The digits. */
export const DIGITS = "0123456789";
/** The symbols, those most sites accept. */
export const SYMBOLS = "!#$%&*+-.:;=?@^_~";
/** Characters easily mistaken for each other, left out with `excludeLookAlikes`. */
export const LOOK_ALIKES = "0O1lI";

const MAXIMUM_LENGTH = 1024;

const setsOf = ({
  lowercase = true,
  uppercase = true,
  digits = true,
  symbols = true,
  excludeLookAlikes = false,
}: PasswordOptions): string[] =>
  [lowercase && LOWERCASE, uppercase && UPPERCASE, digits && DIGITS, symbols && SYMBOLS]
    .filter((set) => set !== false)
    .map((set) =>
      excludeLookAlikes ? [...set].filter((character) => !LOOK_ALIKES.includes(character)).join("") : set,
    );

const log2 = (value: bigint): number => {
  const bits = value.toString(2).length;
  if (bits <= 52) return Math.log2(Number(value));
  return bits - 52 + Math.log2(Number(value >> BigInt(bits - 52)));
};

/**
 * A random password from the chosen sets, holding at least one character of each, drawn without bias (rejection
 * sampling from WebCrypto, and whole passwords missing a set drawn again, so every valid password is as likely).
 * Throws a `RangeError` for settings that can't make one.
 *
 * @example
 * generatePassword(); // "q7#Rk.2mZ@w9u!Xe4p_T", 20 characters
 * generatePassword({ length: 32, symbols: false, excludeLookAlikes: true });
 */
export function generatePassword(options: PasswordOptions = {}, { crypto }: { crypto?: Crypto } = {}): string {
  const { length = 20 } = options;
  const sets = setsOf(options);
  if (sets.length === 0) throw new RangeError("choose at least one set of characters");
  if (!Number.isInteger(length) || length < sets.length || length > MAXIMUM_LENGTH) {
    throw new RangeError("length out of range");
  }
  const pool = sets.join("");
  for (;;) {
    let password = "";
    for (let index = 0; index < length; index += 1) password += pool[randomIndex(pool.length, { crypto })];
    if (sets.every((set) => [...password].some((character) => set.includes(character)))) return password;
  }
}

/**
 * The entropy in bits of `generatePassword` with these settings: log2 of how many passwords it can make, every set
 * present (counted exactly by inclusion and exclusion). 0 for settings it refuses.
 *
 * @example
 * passwordEntropy({ length: 20 }); // about 125
 */
export function passwordEntropy(options: PasswordOptions = {}): number {
  const { length = 20 } = options;
  const sets = setsOf(options);
  if (sets.length === 0 || length < sets.length) return 0;
  const total = sets.reduce((sum, set) => sum + set.length, 0);
  let count = 0n;
  for (let mask = 0; mask < 2 ** sets.length; mask += 1) {
    let missing = 0;
    let size = 0;
    sets.forEach((set, index) => {
      if (mask & (2 ** index)) {
        missing += 1;
        size += set.length;
      }
    });
    const term = BigInt(total - size) ** BigInt(length);
    count += missing % 2 === 0 ? term : -term;
  }
  return log2(count);
}
