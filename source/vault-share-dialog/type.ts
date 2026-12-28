import type { FolderClient } from "@sharadox/end-to-end-encryption-web-library/folder-client/type";
import type { Vault } from "@sharadox/credential-web-library/credential-store/type";
import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/** What `VaultShareDialog` takes. */
export type VaultShareDialogProperties = {
  locale: CredentialLocale;
  /**
   * The folder client the store runs on (`memberList`, `memberAdd`, `memberSet`, `memberRemove`, `memberAccept`, and
   * `folderRotate` for a vault someone left).
   */
  client: Pick<
    FolderClient,
    "memberList" | "memberAdd" | "memberSet" | "memberRemove" | "memberAccept" | "folderRotate"
  >;
  /**
   * Finds the account a typed Identifier names (the account library's public key read): its account id, which the
   * folder knows it by, so a renamed Identifier never breaks a member, and its fingerprint to compare before adding.
   * `null` when no account has that Identifier. Agents are added by their Access id, without it.
   */
  resolveAccount: (identifier: string) => Promise<{ accountId: string; fingerprint: string } | null>;
  /**
   * The handle (Identifier) of an account member, by its account id (the account library's public key read with
   * `?account=`), so members are shown by handle, never by name. Without it, or when it answers null or throws, the
   * member shows by its account id.
   */
  resolveHandle?: (accountId: string) => Promise<string | null>;
  /** The vault shared, or the invitation to accept (`vault.invitation`). */
  vault: Vault;
  open: boolean;
  onClose: () => void;
  /** Members or the invitation changed: load the vaults again. */
  onChanged?: () => void;
};
