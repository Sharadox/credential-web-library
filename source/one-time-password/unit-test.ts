import { expect, test } from "vitest";
import { encodeBase32 } from "@sharadox/credential-web-library/base-32";
import {
  buildOneTimePasswordUri,
  generateCounterOneTimePassword,
  generateOneTimePassword,
  oneTimePasswordSecondsRemaining,
  parseOneTimePassword,
} from "@sharadox/credential-web-library/one-time-password";
import { OneTimePasswordError } from "@sharadox/credential-web-library/one-time-password-error";
import type { OneTimePasswordAlgorithm } from "@sharadox/credential-web-library/one-time-password/type";

const ascii = (text: string) => new TextEncoder().encode(text);

const SECRETS: Record<OneTimePasswordAlgorithm, string> = {
  "SHA-1": "12345678901234567890",
  "SHA-256": "12345678901234567890123456789012",
  "SHA-512": "1234567890123456789012345678901234567890123456789012345678901234",
};

// RFC 6238, appendix B.
const VECTORS: [number, Record<OneTimePasswordAlgorithm, string>][] = [
  [59, { "SHA-1": "94287082", "SHA-256": "46119246", "SHA-512": "90693936" }],
  [1111111109, { "SHA-1": "07081804", "SHA-256": "68084774", "SHA-512": "25091201" }],
  [1111111111, { "SHA-1": "14050471", "SHA-256": "67062674", "SHA-512": "99943326" }],
  [1234567890, { "SHA-1": "89005924", "SHA-256": "91819424", "SHA-512": "93441116" }],
  [2000000000, { "SHA-1": "69279037", "SHA-256": "90698825", "SHA-512": "38618901" }],
  [20000000000, { "SHA-1": "65353130", "SHA-256": "77737706", "SHA-512": "47863826" }],
];

test("generates the RFC 6238 codes for all three algorithms", async () => {
  for (const [seconds, codes] of VECTORS) {
    for (const algorithm of Object.keys(SECRETS) as OneTimePasswordAlgorithm[]) {
      const configuration = {
        secret: encodeBase32(ascii(SECRETS[algorithm])),
        algorithm,
        digits: 8,
        period: 30,
        issuer: "",
        account: "",
      };
      expect(await generateOneTimePassword({ configuration, time: seconds * 1000 })).toBe(codes[algorithm]);
    }
  }
});

test("generates the RFC 4226 counter codes", async () => {
  const codes = ["755224", "287082", "359152", "969429", "338314", "254676", "287922", "162583", "399871", "520489"];
  for (const [counter, code] of codes.entries()) {
    expect(
      await generateCounterOneTimePassword({ key: ascii(SECRETS["SHA-1"]), counter, algorithm: "SHA-1", digits: 6 }),
    ).toBe(code);
  }
});

test("uses the current time and the given crypto", async () => {
  const configuration = parseOneTimePassword("JBSWY3DPEHPK3PXP");
  expect(await generateOneTimePassword({ configuration })).toMatch(/^\d{6}$/);
  expect(await generateOneTimePassword({ configuration, crypto: globalThis.crypto, time: 0 })).toBe("282760");
});

test("counts the seconds left in the period", () => {
  expect(oneTimePasswordSecondsRemaining({ period: 30, time: 59_000 })).toBe(1);
  expect(oneTimePasswordSecondsRemaining({ period: 30, time: 60_000 })).toBe(30);
  expect(oneTimePasswordSecondsRemaining({ period: 60, time: 61_500 })).toBe(59);
  expect(oneTimePasswordSecondsRemaining({ period: 30 })).toBeLessThanOrEqual(30);
});

test("parses an otpauth URI with every parameter", () => {
  expect(
    parseOneTimePassword(
      "otpauth://totp/ACME%20Co:ana%40example.com?secret=jbswy3dpehpk3pxp&issuer=ACME%20Co&algorithm=sha256&digits=8&period=60",
    ),
  ).toEqual({
    secret: "JBSWY3DPEHPK3PXP",
    algorithm: "SHA-256",
    digits: 8,
    period: 60,
    issuer: "ACME Co",
    account: "ana@example.com",
  });
});

test("takes the issuer from the label, defaults the rest, and prefers the issuer parameter", () => {
  expect(parseOneTimePassword("otpauth://totp/Mail:ana?secret=JBSWY3DPEHPK3PXP")).toEqual({
    secret: "JBSWY3DPEHPK3PXP",
    algorithm: "SHA-1",
    digits: 6,
    period: 30,
    issuer: "Mail",
    account: "ana",
  });
  expect(parseOneTimePassword("OTPAUTH://TOTP/ana?secret=JBSWY3DPEHPK3PXP&issuer=Bank&algorithm=SHA512")).toMatchObject(
    {
      issuer: "Bank",
      account: "ana",
      algorithm: "SHA-512",
    },
  );
  expect(parseOneTimePassword("otpauth://totp/?secret=JBSWY3DPEHPK3PXP")).toMatchObject({ issuer: "", account: "" });
});

test("accepts a bare base32 secret, tolerating spaces, lowercase and padding", () => {
  expect(parseOneTimePassword(" jbsw y3dp ehpk 3pxp== ")).toEqual({
    secret: "JBSWY3DPEHPK3PXP",
    algorithm: "SHA-1",
    digits: 6,
    period: 30,
    issuer: "",
    account: "",
  });
});

test("refuses counter-based, malformed and unsupported ones with a reason", () => {
  const reason = (input: string) => {
    try {
      parseOneTimePassword(input);
    } catch (error) {
      expect(error).toBeInstanceOf(OneTimePasswordError);
      return (error as OneTimePasswordError).reason;
    }
  };
  expect(reason("otpauth://hotp/Mail?secret=JBSWY3DPEHPK3PXP&counter=1")).toBe("counter-based-unsupported");
  expect(reason("otpauth://totp/Mail")).toBe("secret-invalid");
  expect(reason("otpauth://totp/Mail?secret=1234")).toBe("secret-invalid");
  expect(reason("")).toBe("secret-invalid");
  expect(reason("not a secret!")).toBe("secret-invalid");
  expect(reason("otpauth://totp/Mail?secret=JBSWY3DPEHPK3PXP&algorithm=MD5")).toBe("algorithm-unsupported");
  expect(reason("otpauth://totp/Mail?secret=JBSWY3DPEHPK3PXP&digits=5")).toBe("digits-unsupported");
  expect(reason("otpauth://totp/Mail?secret=JBSWY3DPEHPK3PXP&digits=9")).toBe("digits-unsupported");
  expect(reason("otpauth://totp/Mail?secret=JBSWY3DPEHPK3PXP&period=0")).toBe("period-invalid");
  expect(reason("otpauth://totp/Mail?secret=JBSWY3DPEHPK3PXP&period=1.5")).toBe("period-invalid");
  expect(reason("otpauth://steam/Mail?secret=JBSWY3DPEHPK3PXP")).toBe("malformed");
  expect(reason("otpauth://totp/%E0%A4%A?secret=JBSWY3DPEHPK3PXP")).toBe("malformed");
  expect(reason("otpauth:")).toBe("malformed");
  expect(new OneTimePasswordError("malformed").message).toBe("one-time password refused: malformed");
});

test("builds a URI that parses back", () => {
  const configuration = {
    secret: "JBSWY3DPEHPK3PXP",
    algorithm: "SHA-256" as const,
    digits: 7,
    period: 45,
    issuer: "ACME Co",
    account: "ana@example.com",
  };
  const uri = buildOneTimePasswordUri(configuration);
  expect(uri).toBe(
    "otpauth://totp/ACME%20Co:ana%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=ACME%20Co&algorithm=SHA256&digits=7&period=45",
  );
  expect(parseOneTimePassword(uri)).toEqual(configuration);
  expect(buildOneTimePasswordUri({ ...configuration, issuer: "" })).toBe(
    "otpauth://totp/ana%40example.com?secret=JBSWY3DPEHPK3PXP&algorithm=SHA256&digits=7&period=45",
  );
});
