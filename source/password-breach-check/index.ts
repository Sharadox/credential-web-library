import type {
  PasswordBreachCheckOptions,
  PasswordBreachResult,
} from "@sharadox/credential-web-library/password-breach-check/type";

/** Have I Been Pwned's Pwned Passwords API: the only origin `checkPasswordBreach` asks (a site's `connect-src`). */
export const PWNED_PASSWORDS_ORIGIN = "https://api.pwnedpasswords.com";

/** Uppercase hex of a password's SHA-1: the format Pwned Passwords indexes by, not cryptography of our own. */
async function sha1Of(password: string) {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(password));
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

/**
 * Whether a password appears in Have I Been Pwned's known leaks, by k-anonymity: it is hashed with SHA-1 on this
 * device, only the hash's first 5 characters are sent (`GET /range/<prefix>`, padded so the answer's size says
 * nothing, without cookies, cache or referrer), and the other 35 are compared here with the suffixes that come back
 * (padding lines, count 0, never match). The password and its full hash never leave the device and are never
 * logged. A refused answer, a network failure or anything that throws (hashing included) is `{ failed: true }`, never
 * a safe result, and the promise never rejects. Run it only when the
 * person asks.
 *
 * @example
 * await checkPasswordBreach("password"); // { breached: true, count: 52373976 }
 */
export async function checkPasswordBreach(
  password: string,
  { fetcher = fetch }: PasswordBreachCheckOptions = {},
): Promise<PasswordBreachResult> {
  if (!password) return { breached: false, count: 0 };
  let suffix: string;
  let range: string;
  try {
    // Hashing, asking and reading all fail the same way: no WebCrypto, a refused digest, a Content Security Policy
    // block or no network (a TypeError), a body cut short. Any of them is "couldn't check", never "safe".
    const hash = await sha1Of(password);
    suffix = hash.slice(5);
    const answer = await fetcher(`${PWNED_PASSWORDS_ORIGIN}/range/${hash.slice(0, 5)}`, {
      method: "GET",
      headers: { "Add-Padding": "true" },
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
    });
    if (answer.status !== 200) return { failed: true };
    range = await answer.text();
  } catch {
    return { failed: true };
  }
  for (const line of range.split(/\r?\n/)) {
    const [lineSuffix = "", count = "0"] = line.trim().split(":");
    if (lineSuffix.toUpperCase() !== suffix) continue;
    const times = Number.parseInt(count, 10);
    return times > 0 ? { breached: true, count: times } : { breached: false, count: 0 };
  }
  return { breached: false, count: 0 };
}
