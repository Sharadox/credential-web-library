import { expect, test } from "vitest";
import {
  DIGITS,
  LOOK_ALIKES,
  LOWERCASE,
  SYMBOLS,
  UPPERCASE,
  generatePassword,
  passwordEntropy,
} from "@sharadox/credential-web-library/password-generate";
import { chiSquare, seededCrypto } from "@sharadox/credential-web-library/test-fixture/seeded-crypto";

test("makes a 20-character password from every set by default", () => {
  const password = generatePassword();
  expect(password).toHaveLength(20);
  for (const set of [LOWERCASE, UPPERCASE, DIGITS, SYMBOLS]) {
    expect([...password].some((character) => set.includes(character))).toBe(true);
  }
});

test("always holds at least one of each chosen set, even when short", () => {
  const crypto = seededCrypto(7);
  for (let run = 0; run < 500; run += 1) {
    const password = generatePassword({ length: 4 }, { crypto });
    expect(password).toHaveLength(4);
    for (const set of [LOWERCASE, UPPERCASE, DIGITS, SYMBOLS]) {
      expect([...password].some((character) => set.includes(character))).toBe(true);
    }
  }
});

test("uses only the chosen sets and leaves look-alikes out when asked", () => {
  const crypto = seededCrypto(11);
  const digits = generatePassword(
    { length: 64, lowercase: false, uppercase: false, symbols: false, excludeLookAlikes: true },
    { crypto },
  );
  expect(digits).toMatch(/^[2-9]{64}$/);
  const letters = generatePassword({ length: 200, digits: false, symbols: false, excludeLookAlikes: true }, { crypto });
  expect([...letters].some((character) => LOOK_ALIKES.includes(character))).toBe(false);
  expect(letters).toMatch(/^[a-zA-Z]+$/);
});

test("draws every character evenly (chi-square on a seeded source)", () => {
  const crypto = seededCrypto(2027);
  const counts = new Map([...LOWERCASE].map((character) => [character, 0]));
  for (let run = 0; run < 2000; run += 1) {
    for (const character of generatePassword(
      { length: 32, uppercase: false, digits: false, symbols: false },
      { crypto },
    )) {
      counts.set(character, counts.get(character)! + 1);
    }
  }
  // 25 degrees of freedom: 52.62 is the 99.9% critical value.
  expect(chiSquare([...counts.values()])).toBeLessThan(52.62);
});

test("refuses settings that can't make a password", () => {
  expect(() => generatePassword({ lowercase: false, uppercase: false, digits: false, symbols: false })).toThrow(
    RangeError,
  );
  expect(() => generatePassword({ length: 3 })).toThrow(RangeError);
  expect(() => generatePassword({ length: 1025 })).toThrow(RangeError);
  expect(() => generatePassword({ length: 8.5 })).toThrow(RangeError);
});

test("counts the entropy of the chosen settings exactly", () => {
  expect(passwordEntropy({ length: 10, uppercase: false, digits: false, symbols: false })).toBeCloseTo(
    10 * Math.log2(26),
    10,
  );
  // Two sets of 26 and 10, length 2: 36² - 26² - 10² + 0 = 520 passwords hold both.
  expect(passwordEntropy({ length: 2, uppercase: false, symbols: false })).toBeCloseTo(Math.log2(520), 10);
  expect(passwordEntropy()).toBeGreaterThan(120);
  expect(passwordEntropy({ length: 1000 })).toBeGreaterThan(6000);
  expect(passwordEntropy({ length: 2 })).toBe(0);
});
