import { expect, test } from "vitest";
import { decodeBase32, encodeBase32 } from "@sharadox/credential-web-library/base-32";

const VECTORS: [string, string][] = [
  ["", ""],
  ["f", "MY======"],
  ["fo", "MZXQ===="],
  ["foo", "MZXW6==="],
  ["foob", "MZXW6YQ="],
  ["fooba", "MZXW6YTB"],
  ["foobar", "MZXW6YTBOI======"],
];

const bytes = (text: string) => new TextEncoder().encode(text);

test("encodes and decodes the RFC 4648 vectors", () => {
  for (const [plain, encoded] of VECTORS) {
    expect(encodeBase32(bytes(plain), { padding: true })).toBe(encoded);
    expect(encodeBase32(bytes(plain))).toBe(encoded.replace(/=/g, ""));
    expect(decodeBase32(encoded)).toEqual(bytes(plain));
  }
});

test("tolerates lowercase, spaces, hyphens and missing padding", () => {
  expect(decodeBase32("mzxw 6ytb-oi")).toEqual(bytes("foobar"));
});

test("refuses characters outside the alphabet", () => {
  expect(() => decodeBase32("MZXW1")).toThrow("not base32");
  expect(() => decodeBase32("MZ=XW")).toThrow("not base32");
});
