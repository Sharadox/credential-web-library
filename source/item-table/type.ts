import type { StoredItem, Vault } from "@sharadox/credential-web-library/credential-store/type";
import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/** What `ItemTable` takes. */
export type ItemTableProperties = {
  locale: CredentialLocale;
  /** The items (`itemList`, or several vaults' together); undefined while on their way (skeleton rows show). */
  items: readonly StoredItem[] | undefined;
  /** The vaults: given, a Vault column names each item's (for All Items). */
  vaults?: readonly Vault[];
  /** Opens an item (its name becomes a button). */
  onItemSelect?: (item: StoredItem) => void;
  /** Where an item leads (its name becomes a link): instead of `onItemSelect`. */
  itemHref?: (item: StoredItem) => string;
  /** Add Item, in the empty state (no button without it). */
  onItemAdd?: () => void;
  /** Import, in the empty state (no button without it). */
  onImport?: () => void;
  /** Shows the items in the trash instead of the others. */
  trash?: boolean;
};
