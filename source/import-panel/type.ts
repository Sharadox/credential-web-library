import type { CredentialStore, Vault } from "@sharadox/credential-web-library/credential-store/type";
import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/** The files `ImportPanel` reads. */
export type ImportSource = "google" | "proton-pass" | "bitwarden";

/** What `ImportPanel` takes. */
export type ImportPanelProperties = {
  locale: CredentialLocale;
  /** Where the items go (`importInto`). */
  store: CredentialStore;
  /** The account's vaults, to import into one of them (undefined while on their way: new vaults only). */
  vaults: readonly Vault[] | undefined;
  /** Once imported: how many items, and each imported vault's id (load the vaults and items again). */
  onImported?: (result: { created: number; vaults: { name: string; id: string }[] }) => void;
};
