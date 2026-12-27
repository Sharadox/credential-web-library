import type { CredentialItem } from "@sharadox/credential-web-library/credential-item/type";
import { writeCsv } from "@sharadox/credential-web-library/csv-write";

/**
 * Writes the logins among `items` as the CSV Chrome and Google Password Manager import
 * (`name,url,username,password,note`, LF line ends): one row a login, with its first address, its username (its
 * email when it has none) and its password. Other kinds, further addresses, one-time passwords, passkeys, fields and
 * attachments have no place in that format and are left out.
 *
 * @example
 * const csv = exportGooglePasswords((await store.exportAll()).flatMap((vault) => vault.items));
 */
export function exportGooglePasswords(items: CredentialItem[]): string {
  const rows = items.flatMap((item) =>
    item.kind === "login"
      ? [[item.name, item.urls[0] ?? "", item.username || item.email, item.password, item.note]]
      : [],
  );
  return writeCsv([["name", "url", "username", "password", "note"], ...rows], { lineEnd: "\n" });
}
