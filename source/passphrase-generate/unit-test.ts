import { expect, test } from "vitest";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import { generatePassphrase, passphraseEntropy } from "@sharadox/credential-web-library/passphrase-generate";
import { chiSquare, seededCrypto } from "@sharadox/credential-web-library/test-fixture/seeded-crypto";

test("makes five words from the English list, joined by hyphens, by default", () => {
  const words = generatePassphrase().split("-");
  expect(words).toHaveLength(5);
  for (const word of words) expect(wordlist).toContain(word);
});

test("capitalizes, uses the separator and adds one digit when asked", () => {
  const crypto = seededCrypto(5);
  for (let run = 0; run < 50; run += 1) {
    const passphrase = generatePassphrase({ words: 4, separator: " ", capitalize: true, digit: true }, { crypto });
    const words = passphrase.split(" ");
    expect(words).toHaveLength(4);
    expect(words.every((word) => /^[A-Z][a-z]+\d?$/.test(word))).toBe(true);
    expect(passphrase.match(/\d/g)).toHaveLength(1);
  }
});

test("draws words evenly (chi-square over the list's first letters' 2048 slots)", () => {
  const crypto = seededCrypto(99);
  const counts = Array.from({ length: 16 }, () => 0);
  for (let run = 0; run < 4000; run += 1) {
    for (const word of generatePassphrase({ words: 8 }, { crypto }).split("-")) {
      counts[Math.floor(wordlist.indexOf(word) / 128)]! += 1;
    }
  }
  // 15 degrees of freedom: 37.70 is the 99.9% critical value.
  expect(chiSquare(counts)).toBeLessThan(37.7);
});

test("refuses word counts out of range", () => {
  expect(() => generatePassphrase({ words: 2 })).toThrow(RangeError);
  expect(() => generatePassphrase({ words: 21 })).toThrow(RangeError);
  expect(() => generatePassphrase({ words: 4.5 })).toThrow(RangeError);
});

test("counts 11 bits a word, plus the digit and its place", () => {
  expect(passphraseEntropy()).toBe(55);
  expect(passphraseEntropy({ words: 4, digit: true })).toBeCloseTo(44 + Math.log2(40), 10);
});
