import type { ClipboardTarget } from "@sharadox/credential-web-library/clipboard-clear/type";
import type { CredentialStore, StoredItem, Vault } from "@sharadox/credential-web-library/credential-store/type";
import type { PasswordBreachResult } from "@sharadox/credential-web-library/password-breach-check/type";
import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/** What `ItemPanel` takes. */
export type ItemPanelProperties = {
  locale: CredentialLocale;
  /** Where Move, Delete and Restore go (`itemMove`, `itemDelete`, `itemRestore`). */
  store: CredentialStore;
  /** The item (`itemRead`, or a row of `itemList`); undefined while on its way (a skeleton shows). */
  item: StoredItem | undefined;
  /** The account's vaults: the item's own names it, the others it may write to are where Move can take it. */
  vaults: readonly Vault[];
  /** The link back to the list ("Items" unless told). */
  back?: { href: string; label?: string };
  /** Edit: show `ItemForm` instead (no button without it, nor in a vault it may not write to). */
  onEdit?: () => void;
  /** A change the store accepted (moved, in the trash, restored): the item as it is now, to update the list. */
  onChange?: (item: StoredItem) => void;
  /** Milliseconds before a copied value is cleared (30 seconds unless told: the Locking setting's choice). */
  clipboardClearAfter?: number;
  clipboard?: ClipboardTarget;
  /** Check for Leaks on a login's password (`checkPasswordBreach` unless told: tests pass their own). */
  breachCheck?: (password: string) => Promise<PasswordBreachResult>;
  /** Saves an attachment (`downloadFile` unless told). */
  download?: (file: { name: string; mediaType: string; content: Uint8Array<ArrayBuffer> }) => void;
};
