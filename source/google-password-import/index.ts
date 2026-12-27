import { createImportCollector } from "@sharadox/credential-web-library/credential-import";
import type { ImportOptions, ImportResult } from "@sharadox/credential-web-library/credential-import/type";
import { parseCsvTable } from "@sharadox/credential-web-library/csv-parse";
import { ImportError } from "@sharadox/credential-web-library/import-error";

const REQUIRED = ["url", "username", "password"];

const hostOf = (address: string): string => {
  try {
    const url = new URL(address);
    return url.protocol === "https:" || url.protocol === "http:" ? url.hostname : "";
  } catch {
    return "";
  }
};

/**
 * Imports the CSV Google Password Manager and Chrome export (`name,url,username,password,note`; older files have no
 * `note`) into one vault named `vaultName`: every row a login, named after its `name` or else its address's host. A
 * row with no address, username or password is skipped as `empty`. Throws an `ImportError` (`malformed`) for a file
 * without those columns or that isn't CSV.
 *
 * @example
 * const { vaults, skipped } = importGooglePasswords(await file.text(), { vaultName: "Google Passwords" });
 */
export function importGooglePasswords(text: string, { vaultName }: ImportOptions): ImportResult {
  let table: ReturnType<typeof parseCsvTable>;
  try {
    table = parseCsvTable(text);
  } catch {
    throw new ImportError("malformed");
  }
  if (!REQUIRED.every((column) => table.header.includes(column))) throw new ImportError("malformed");
  const collector = createImportCollector();
  collector.vault(vaultName);
  table.records.forEach((record, index) => {
    const { name = "", url = "", username = "", password = "", note = "" } = record;
    const position = index + 1;
    if (!url && !username && !password) {
      collector.skip(position, name, "empty");
      return;
    }
    collector.add(vaultName, position, {
      kind: "login",
      name: name || hostOf(url) || url,
      username,
      password,
      urls: url ? [url] : [],
      note,
    });
  });
  return collector.result();
}
