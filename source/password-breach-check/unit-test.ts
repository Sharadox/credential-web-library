import { expect, test, vi } from "vitest";
import { checkPasswordBreach, PWNED_PASSWORDS_ORIGIN } from "@sharadox/credential-web-library/password-breach-check";
import { PASSWORD_HASH, PASSWORD_RANGE } from "@sharadox/credential-web-library/test-fixture/pwned-passwords-range";

/** A fake fetch answering the range with a body and a status, keeping each request. */
const fakeFetch = (body: string, status = 200) => {
  const requests: { url: string; init: RequestInit }[] = [];
  const fetcher = vi.fn(async (url: string | URL | Request, init: RequestInit = {}) => {
    requests.push({ url: String(url), init });
    return new Response(body, { status });
  });
  return { fetcher: fetcher as unknown as typeof fetch, requests };
};

test("a leaked password is found, with how many times it leaked", async () => {
  const { fetcher } = fakeFetch(PASSWORD_RANGE);
  expect(await checkPasswordBreach("password", { fetcher })).toEqual({ breached: true, count: 52373976 });
});

test("only the hash's first 5 characters are sent, to the range address, padded, without cookies, cache or referrer", async () => {
  const { fetcher, requests } = fakeFetch(PASSWORD_RANGE);
  await checkPasswordBreach("password", { fetcher });
  expect(PWNED_PASSWORDS_ORIGIN).toBe("https://api.pwnedpasswords.com");
  expect(requests).toHaveLength(1);
  const [{ url, init }] = requests as [{ url: string; init: RequestInit }];
  expect(url).toBe("https://api.pwnedpasswords.com/range/5BAA6");
  expect(init.method ?? "GET").toBe("GET");
  expect(init.body).toBeUndefined();
  expect(new Headers(init.headers).get("Add-Padding")).toBe("true");
  expect([...new Headers(init.headers).keys()].map((name) => name.toLowerCase())).toEqual(["add-padding"]);
  expect(init).toMatchObject({ credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer" });
  // Neither the password nor the rest of its hash is in anything sent (the path after the origin, and the options).
  const sent = JSON.stringify({ path: url.slice(PWNED_PASSWORDS_ORIGIN.length), init });
  expect(sent).not.toContain("password");
  expect(sent.toUpperCase()).not.toContain(PASSWORD_HASH.slice(5));
  expect(sent.toUpperCase()).not.toContain(PASSWORD_HASH);
});

test("a password whose suffix isn't in the range wasn't found", async () => {
  const { fetcher, requests } = fakeFetch(PASSWORD_RANGE);
  // Another password: its prefix is asked for, and the recorded range doesn't hold its suffix.
  expect(await checkPasswordBreach("a-long-and-truly-random-passphrase-91", { fetcher })).toEqual({
    breached: false,
    count: 0,
  });
  expect(requests[0]!.url).toMatch(/^https:\/\/api\.pwnedpasswords\.com\/range\/[0-9A-F]{5}$/);
});

test("padding lines (count 0) never count as found", async () => {
  // A range where "password"'s suffix appears only as padding.
  const { fetcher } = fakeFetch(`${PASSWORD_HASH.slice(5)}:0\r\n204DFFEA49BD84BA1AB85300F0A51F2B411:0`);
  expect(await checkPasswordBreach("password", { fetcher })).toEqual({ breached: false, count: 0 });
});

test("lowercase hex and a missing final line end still match", async () => {
  const { fetcher } = fakeFetch(`${PASSWORD_HASH.slice(5).toLowerCase()}:3`);
  expect(await checkPasswordBreach("password", { fetcher })).toEqual({ breached: true, count: 3 });
});

test("a refused answer or a network failure is a failed check, never a safe one", async () => {
  expect(await checkPasswordBreach("password", fakeFetch("", 503))).toEqual({ failed: true });
  expect(await checkPasswordBreach("password", fakeFetch("Too many requests", 429))).toEqual({ failed: true });
  const offline = vi.fn(async () => {
    throw new TypeError("Failed to fetch");
  }) as unknown as typeof fetch;
  expect(await checkPasswordBreach("password", { fetcher: offline })).toEqual({ failed: true });
});

test("an empty password isn't sent anywhere", async () => {
  const { fetcher, requests } = fakeFetch(PASSWORD_RANGE);
  expect(await checkPasswordBreach("", { fetcher })).toEqual({ breached: false, count: 0 });
  expect(requests).toHaveLength(0);
});

test("without a fetcher, the page's own fetch is used", async () => {
  const original = globalThis.fetch;
  const { fetcher, requests } = fakeFetch(PASSWORD_RANGE);
  globalThis.fetch = fetcher;
  try {
    expect(await checkPasswordBreach("password")).toEqual({ breached: true, count: 52373976 });
    expect(requests).toHaveLength(1);
  } finally {
    globalThis.fetch = original;
  }
});

test("a fetch that throws a TypeError (a Content Security Policy block, offline) is a failed check", async () => {
  const blocked = vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))) as unknown as typeof fetch;
  expect(await checkPasswordBreach("password", { fetcher: blocked })).toEqual({ failed: true });
  const throwsAtOnce = vi.fn(() => {
    throw new TypeError("Refused to connect");
  }) as unknown as typeof fetch;
  expect(await checkPasswordBreach("password", { fetcher: throwsAtOnce })).toEqual({ failed: true });
});

test("hashing that throws (no WebCrypto, a refused digest) is a failed check, never a rejection", async () => {
  const { fetcher, requests } = fakeFetch(PASSWORD_RANGE);
  const digest = vi.spyOn(crypto.subtle, "digest").mockRejectedValueOnce(new Error("refused"));
  try {
    expect(await checkPasswordBreach("password", { fetcher })).toEqual({ failed: true });
    expect(requests).toHaveLength(0);
  } finally {
    digest.mockRestore();
  }
});

test("an answer whose body can't be read is a failed check", async () => {
  const broken = vi.fn(async () => ({
    status: 200,
    text: () => Promise.reject(new TypeError("aborted")),
  })) as unknown as typeof fetch;
  expect(await checkPasswordBreach("password", { fetcher: broken })).toEqual({ failed: true });
});
