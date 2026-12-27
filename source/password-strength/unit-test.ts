import { expect, test } from "vitest";
import { estimatePasswordStrength } from "@sharadox/credential-web-library/password-strength";

test("rates passwords from very weak to very strong", () => {
  expect(estimatePasswordStrength("")).toEqual({ entropy: 0, strength: "very-weak" });
  expect(estimatePasswordStrength("password").strength).toBe("weak");
  expect(estimatePasswordStrength("Tr0ub4dor").strength).toBe("fair");
  expect(estimatePasswordStrength("Tr0ub4dor&3xyzQ").strength).toBe("strong");
  expect(estimatePasswordStrength("k#8Lq!2vZ@p9Xw$4Rt").strength).toBe("very-strong");
});

test("counts repeats and runs as almost nothing", () => {
  expect(estimatePasswordStrength("aaaaaaaaaaaa").strength).toBe("very-weak");
  expect(estimatePasswordStrength("abcdefghijkl").strength).toBe("very-weak");
  expect(estimatePasswordStrength("987654321").strength).toBe("very-weak");
});

test("counts characters beyond ASCII as a large set", () => {
  expect(estimatePasswordStrength("ção").entropy).toBeGreaterThan(estimatePasswordStrength("cao").entropy);
  expect(estimatePasswordStrength("a b").entropy).toBeCloseTo(3 * Math.log2(26 + 33), 10);
});

test("rates an exact entropy, a generated password's, with the same limits", async () => {
  const { rateEntropy } = await import("@sharadox/credential-web-library/password-strength");
  expect([0, 28, 40, 60, 90, 128].map(rateEntropy)).toEqual([
    "very-weak",
    "weak",
    "fair",
    "strong",
    "very-strong",
    "very-strong",
  ]);
});
