import { createCredentialItem } from "@sharadox/credential-web-library/credential-item";
import { CredentialItemError } from "@sharadox/credential-web-library/credential-item-error";
import type {
  CredentialField,
  CredentialItemInput,
  CredentialItemKind,
} from "@sharadox/credential-web-library/credential-item/type";
import { buildOneTimePasswordUri, parseOneTimePassword } from "@sharadox/credential-web-library/one-time-password";
import type { ImportedVault, ImportResult } from "@sharadox/credential-web-library/credential-import/type";

/** What `createImportCollector` gives an importer. */
export type ImportCollector = {
  /** The vault of that name, made (empty) the first time it is named. */
  vault: (name: string) => ImportedVault;
  /** Makes an item and puts it in its vault, or records why it was refused. */
  add: <Kind extends CredentialItemKind>(vaultName: string, position: number, input: CredentialItemInput<Kind>) => void;
  skip: (position: number, name: string, reason: string) => void;
  result: () => ImportResult;
};

/**
 * Gathers an importer's items into vaults by name, in the order they first appear, and the entries it skipped. An
 * item `createCredentialItem` refuses (too large, invalid) is skipped with its reason, never thrown.
 *
 * @example
 * const collector = createImportCollector();
 * collector.add("Personal", 1, { kind: "login", name: "Bank" });
 * collector.result(); // { vaults: [{ name: "Personal", items: [...] }], skipped: [] }
 */
export function createImportCollector(): ImportCollector {
  const vaults = new Map<string, ImportedVault>();
  const skipped: ImportResult["skipped"] = [];
  const vault = (name: string) => {
    if (!vaults.has(name)) vaults.set(name, { name, items: [] });
    return vaults.get(name)!;
  };
  return {
    vault,
    add: (vaultName, position, input) => {
      try {
        const item = createCredentialItem(input);
        vault(vaultName).items.push(item);
      } catch (error) {
        skipped.push({ position, name: input.name ?? "", reason: (error as CredentialItemError).reason });
      }
    },
    skip: (position, name, reason) => {
      skipped.push({ position, name, reason });
    },
    result: () => ({ vaults: [...vaults.values()], skipped }),
  };
}

/**
 * A value from an export as text: strings as they are, numbers written out, anything else empty.
 *
 * @example
 * importText(null); // ""
 */
export function importText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

/**
 * A date from an export as ISO 8601: Unix seconds (a number or digits) or any date `Date` reads; undefined when
 * missing or unreadable (the item then takes the time of the import).
 *
 * @example
 * importDate(1707735320); // "2024-02-12T10:55:20.000Z"
 */
export function importDate(value: unknown): string | undefined {
  const text = importText(value).trim();
  if (text === "") return undefined;
  const time = /^\d+$/.test(text) ? Number(text) * 1000 : Date.parse(text);
  return Number.isNaN(time) ? undefined : new Date(time).toISOString();
}

/**
 * A one-time password from an export as the `otpauth://totp/…` URI an item keeps: null when there is none,
 * undefined when it can't be used (a counter-based one, a malformed secret), so the importer keeps the original in a
 * hidden field instead.
 *
 * @example
 * importOneTimePassword("JBSWY3DPEHPK3PXP"); // "otpauth://totp/?secret=JBSWY3DPEHPK3PXP&algorithm=SHA1&digits=6&period=30"
 */
export function importOneTimePassword(value: string): string | null | undefined {
  if (value.trim() === "") return null;
  try {
    return buildOneTimePasswordUri(parseOneTimePassword(value));
  } catch {
    return undefined;
  }
}

const HIDDEN = /password|private|secret|pin|verification|code/i;

/**
 * The text and number values of an export's record (a type this library has no kind for: a Wi-Fi network, an SSH
 * key, a passport) as fields named by their keys, those whose key names a secret (password, private key, PIN,
 * code…) hidden. Keys in `used`, empty values, lists and objects are left out.
 *
 * @example
 * importValueFields({ ssid: "Office", password: "x" }, []); // [{ name: "ssid", … }, { name: "password", value: "x", hidden: true }]
 */
export function importValueFields(content: Record<string, unknown>, used: string[]): CredentialField[] {
  return Object.entries(content).flatMap(([key, value]) => {
    const text = importText(value);
    return used.includes(key) || text === "" ? [] : [{ name: key, value: text, hidden: HIDDEN.test(key) }];
  });
}
