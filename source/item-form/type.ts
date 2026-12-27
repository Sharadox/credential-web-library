import type { CredentialItemKind } from "@sharadox/credential-web-library/credential-item/type";
import type { CredentialStore, StoredItem } from "@sharadox/credential-web-library/credential-store/type";
import type { PasswordBreachResult } from "@sharadox/credential-web-library/password-breach-check/type";
import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/**
 * Where a save is: `pending` (shown at once, on its way), `saved` (the store has it), `reverted` (refused: the item as
 * it was, or null for a new one, which goes away).
 */
export type ItemFormState = "pending" | "saved" | "reverted";

/** What `ItemForm` takes. */
export type ItemFormProperties = {
  locale: CredentialLocale;
  /** Where the item is saved (`itemCreate`, `itemWrite`). */
  store: CredentialStore;
  /** The vault a new item goes to. */
  vaultId: string;
  /** The item to edit; without it, a new one of `kind`. */
  item?: StoredItem;
  /** A new item's kind: `login` unless told. */
  kind?: CredentialItemKind;
  /**
   * Each step of a save: the item at once (`pending`, to show it in the list and the panel), then as the store saved it
   * (`saved`: close the form), or as it was (`reverted`, with a notification; the form stays, with what was typed).
   */
  onChange?: (item: StoredItem | null, state: ItemFormState) => void;
  /** Cancel: leave without saving. */
  onCancel: () => void;
  /** The current time, for a new item's dates (now unless told). */
  now?: () => Date;
  /** WebCrypto, for the generator and attachment identifiers (the platform's unless told). */
  crypto?: Crypto;
  /** Check for Leaks on a login's password (`checkPasswordBreach` unless told: tests pass their own). */
  breachCheck?: (password: string) => Promise<PasswordBreachResult>;
};
