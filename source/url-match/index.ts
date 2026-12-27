import type { CredentialItem, LoginItem } from "@sharadox/credential-web-library/credential-item/type";

/** How a saved address matches a page: the same host, or the page is on a subdomain of it. */
export type UrlMatch = "exact" | "subdomain";

const parse = (address: string): URL | null => {
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(address) ? address : `https://${address}`);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname ? url : null;
  } catch {
    return null;
  }
};

/**
 * Whether a login's saved address fits a page's address: `exact` for the same host, `subdomain` when the page's host
 * ends with `.` and the saved host, otherwise null. Rules: only http and https pages; an address saved without a
 * scheme counts as https; an https address never fills an http page (a downgrade), an http one fills both; a saved
 * port must be the page's port, and no saved port means the scheme's default. Paths and queries don't matter. No
 * public suffix list: saving `example.co.uk` would match every `*.example.co.uk`, as it should, but saving `co.uk`
 * would too.
 *
 * @example
 * matchUrl("https://bank.example", "https://app.bank.example/home"); // "subdomain"
 */
export function matchUrl(savedAddress: string, pageAddress: string): UrlMatch | null {
  const saved = parse(savedAddress.trim());
  const page = parse(pageAddress.trim());
  if (!saved || !page) return null;
  if (saved.protocol === "https:" && page.protocol === "http:") return null;
  if (saved.port !== page.port) return null;
  if (saved.hostname === page.hostname) return "exact";
  return page.hostname.endsWith(`.${saved.hostname}`) ? "subdomain" : null;
}

/**
 * The logins among `entries` with an address that fits `pageAddress` (see `matchUrl`), those with an exact host
 * first, each in its order. Entries that wrap an item are read through `select`.
 *
 * @example
 * findLogins(items, "https://app.bank.example/sign-in"); // the bank's logins, ready to fill
 */
export function findLogins<Entry = CredentialItem>(
  entries: Entry[],
  pageAddress: string,
  select: (entry: Entry) => CredentialItem = (entry) => entry as CredentialItem,
): Entry[] {
  const exact: Entry[] = [];
  const subdomain: Entry[] = [];
  for (const entry of entries) {
    const item = select(entry);
    if (item.kind !== "login") continue;
    const matches = (item as LoginItem).urls.map((url) => matchUrl(url, pageAddress));
    if (matches.includes("exact")) exact.push(entry);
    else if (matches.includes("subdomain")) subdomain.push(entry);
  }
  return [...exact, ...subdomain];
}
