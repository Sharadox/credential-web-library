import type { CredentialStore, Vault } from "@sharadox/credential-web-library/credential-store/type";
import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/** What `VaultMenu` takes. */
export type VaultMenuProperties = {
  locale: CredentialLocale;
  /** Where Add Vault creates the vault (`vaultCreate`). */
  store: CredentialStore;
  /** The account's vaults (`vaultList`), invitations included; undefined while on their way (a skeleton shows). */
  vaults: readonly Vault[] | undefined;
  /** Items per vault id, shown beside each (none: no counts); All Items shows their sum. */
  counts?: Readonly<Record<string, number>>;
  /** The vault open, or null for All Items. */
  selectedVaultId: string | null;
  /** Where each vault leads (null: All Items), so choosing one is a link (`next/link`, no full reload). */
  vaultHref: (vaultId: string | null) => string;
  /** A vault Add Vault made, once the store has it (load the vaults again; it shows as pending until they come). */
  onVaultCreated?: (vaultId: string) => void;
  /** Review on an invitation: open `VaultShareDialog` for it, where it is accepted. */
  onInvitationOpen?: (vault: Vault) => void;
  /** `side` (folds to icons, remembered under `memory`) or `full` (inside a phone's menu). */
  look?: "side" | "full";
  memory?: string;
  /** A tap on a vault (a phone's menu closes). */
  onNavigate?: () => void;
};
