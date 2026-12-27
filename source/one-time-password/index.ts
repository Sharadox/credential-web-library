import { decodeBase32, encodeBase32 } from "@sharadox/credential-web-library/base-32";
import { OneTimePasswordError } from "@sharadox/credential-web-library/one-time-password-error";
import type {
  OneTimePasswordAlgorithm,
  OneTimePasswordConfiguration,
} from "@sharadox/credential-web-library/one-time-password/type";

const ALGORITHMS: Record<string, OneTimePasswordAlgorithm> = { SHA1: "SHA-1", SHA256: "SHA-256", SHA512: "SHA-512" };
const URI_ALGORITHMS: Record<OneTimePasswordAlgorithm, string> = {
  "SHA-1": "SHA1",
  "SHA-256": "SHA256",
  "SHA-512": "SHA512",
};

const secretOf = (text: string): string => {
  let bytes: Uint8Array;
  try {
    bytes = decodeBase32(text);
  } catch {
    throw new OneTimePasswordError("secret-invalid");
  }
  if (bytes.length === 0) throw new OneTimePasswordError("secret-invalid");
  return encodeBase32(bytes);
};

const parseUri = (input: string): OneTimePasswordConfiguration => {
  let url: URL;
  let label: string;
  try {
    url = new URL(input);
    label = decodeURIComponent(url.pathname.replace(/^\//, ""));
  } catch {
    throw new OneTimePasswordError("malformed");
  }
  const type = url.host.toLowerCase();
  if (type === "hotp") throw new OneTimePasswordError("counter-based-unsupported");
  if (type !== "totp") throw new OneTimePasswordError("malformed");
  const parameters = url.searchParams;
  const secret = secretOf(parameters.get("secret") ?? "");
  const algorithm = ALGORITHMS[(parameters.get("algorithm") ?? "SHA1").toUpperCase()];
  if (!algorithm) throw new OneTimePasswordError("algorithm-unsupported");
  const digits = Number(parameters.get("digits") ?? 6);
  if (![6, 7, 8].includes(digits)) throw new OneTimePasswordError("digits-unsupported");
  const period = Number(parameters.get("period") ?? 30);
  if (!Number.isInteger(period) || period < 1) throw new OneTimePasswordError("period-invalid");
  const separator = label.indexOf(":");
  const labelIssuer = separator === -1 ? "" : label.slice(0, separator).trim();
  const account = (separator === -1 ? label : label.slice(separator + 1)).trim();
  return { secret, algorithm, digits, period, issuer: parameters.get("issuer") ?? labelIssuer, account };
};

/**
 * Reads a one-time password from an `otpauth://totp/…` URI (issuer, account, secret, algorithm, digits, period) or a
 * bare base32 secret, as many exports hold it (then SHA-1, 6 digits, 30 seconds). Throws a `OneTimePasswordError`
 * for counter-based (`hotp`) and malformed ones.
 *
 * @example
 * parseOneTimePassword("otpauth://totp/Bank:ana?secret=JBSWY3DPEHPK3PXP&issuer=Bank");
 * // { secret: "JBSWY3DPEHPK3PXP", algorithm: "SHA-1", digits: 6, period: 30, issuer: "Bank", account: "ana" }
 */
export function parseOneTimePassword(input: string): OneTimePasswordConfiguration {
  const text = input.trim();
  if (/^otpauth:/i.test(text)) return parseUri(text);
  return { secret: secretOf(text), algorithm: "SHA-1", digits: 6, period: 30, issuer: "", account: "" };
}

/**
 * The `otpauth://totp/…` URI of a one-time password, the form an item keeps and a QR code shows.
 *
 * @example
 * buildOneTimePasswordUri({ secret: "JBSWY3DPEHPK3PXP", algorithm: "SHA-1", digits: 6, period: 30, issuer: "Bank", account: "ana" });
 * // "otpauth://totp/Bank:ana?secret=JBSWY3DPEHPK3PXP&issuer=Bank&algorithm=SHA1&digits=6&period=30"
 */
export function buildOneTimePasswordUri(configuration: OneTimePasswordConfiguration): string {
  const { secret, algorithm, digits, period, issuer, account } = configuration;
  const label = issuer ? `${encodeURIComponent(issuer)}:${encodeURIComponent(account)}` : encodeURIComponent(account);
  const issuerParameter = issuer ? `&issuer=${encodeURIComponent(issuer)}` : "";
  return `otpauth://totp/${label}?secret=${secret}${issuerParameter}&algorithm=${URI_ALGORITHMS[algorithm]}&digits=${digits}&period=${period}`;
}

/**
 * The code of a counter-based one-time password (RFC 4226), over WebCrypto's HMAC. Time-based codes use it with the
 * time step as the counter.
 *
 * @example
 * await generateCounterOneTimePassword({ key, counter: 0, algorithm: "SHA-1", digits: 6 }); // "755224" for RFC 4226's key
 */
export async function generateCounterOneTimePassword({
  key,
  counter,
  algorithm,
  digits,
  crypto = globalThis.crypto,
}: {
  key: Uint8Array;
  counter: number;
  algorithm: OneTimePasswordAlgorithm;
  digits: number;
  crypto?: Crypto;
}): Promise<string> {
  const message = new Uint8Array(8);
  new DataView(message.buffer).setBigUint64(0, BigInt(counter));
  const hmacKey = await crypto.subtle.importKey(
    "raw",
    key as Uint8Array<ArrayBuffer>,
    { name: "HMAC", hash: algorithm },
    false,
    ["sign"],
  );
  const hash = new Uint8Array(await crypto.subtle.sign("HMAC", hmacKey, message));
  const offset = hash[hash.length - 1]! & 15;
  const binary = new DataView(hash.buffer).getUint32(offset) & 0x7fffffff;
  return String(binary % 10 ** digits).padStart(digits, "0");
}

/**
 * The current code of a time-based one-time password (RFC 6238), at `time` (milliseconds, now by default).
 *
 * @example
 * const code = await generateOneTimePassword({ configuration: parseOneTimePassword(item.oneTimePassword) });
 */
export async function generateOneTimePassword({
  configuration,
  time = Date.now(),
  crypto,
}: {
  configuration: OneTimePasswordConfiguration;
  time?: number;
  crypto?: Crypto;
}): Promise<string> {
  return generateCounterOneTimePassword({
    key: decodeBase32(configuration.secret),
    counter: Math.floor(time / 1000 / configuration.period),
    algorithm: configuration.algorithm,
    digits: configuration.digits,
    crypto,
  });
}

/**
 * How many seconds the current code has left, from `period` down to 1.
 *
 * @example
 * oneTimePasswordSecondsRemaining({ period: 30 }); // 17
 */
export function oneTimePasswordSecondsRemaining({
  period,
  time = Date.now(),
}: {
  period: number;
  time?: number;
}): number {
  return period - (Math.floor(time / 1000) % period);
}
