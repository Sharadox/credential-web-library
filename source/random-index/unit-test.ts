import { expect, test } from "vitest";
import { randomIndex } from "@sharadox/credential-web-library/random-index";
import { chiSquare, scriptedCrypto, seededCrypto } from "@sharadox/credential-web-library/test-fixture/seeded-crypto";

test("rejects the values that would bias the modulo", () => {
  // 2^32 isn't a multiple of 3: 4294967295 would make 0 more likely, so it is drawn again.
  expect(randomIndex(3, { crypto: scriptedCrypto([4294967295, 7]) })).toBe(1);
  expect(randomIndex(3, { crypto: scriptedCrypto([4294967294]) })).toBe(4294967294 % 3);
  expect(randomIndex(2 ** 32, { crypto: scriptedCrypto([4294967295]) })).toBe(4294967295);
});

test("spreads evenly over a count that doesn't divide 2^32", () => {
  const crypto = seededCrypto(42);
  const counts = Array.from({ length: 7 }, () => 0);
  for (let draw = 0; draw < 70_000; draw += 1) counts[randomIndex(7, { crypto })]! += 1;
  // 6 degrees of freedom: 22.46 is the 99.9% critical value.
  expect(chiSquare(counts)).toBeLessThan(22.46);
});

test("uses the platform's crypto by default and refuses impossible counts", () => {
  expect(randomIndex(10)).toBeLessThan(10);
  expect(() => randomIndex(0)).toThrow(RangeError);
  expect(() => randomIndex(1.5)).toThrow(RangeError);
  expect(() => randomIndex(2 ** 32 + 1)).toThrow(RangeError);
});
