import type { FolderClient } from "@sharadox/end-to-end-encryption-web-library/folder-client/type";
import type { FolderPermission } from "@sharadox/end-to-end-encryption-web-library/folder-api/type";
import type { ImportedVault, ImportResult } from "@sharadox/credential-web-library/credential-import/type";
import type {
  CredentialItem,
  CredentialReadRefusalReason,
} from "@sharadox/credential-web-library/credential-item/type";

/** A vault's metadata, end-to-end encrypted as its folder's metadata. */
export type VaultMetadata = { version: 1; name: string; color?: string; description?: string };

/** A vault: a folder of the account, its metadata decrypted and checked. */
export type Vault = {
  id: string;
  name: string;
  color: string | null;
  description: string | null;
  permission: FolderPermission;
  owner: boolean;
  /** The account's default vault (its Personal vault), at most one per account: made by `vaultEnsure`. */
  default: boolean;
  /** Shared with this account, not accepted yet: its items can't be read until `client.memberAccept`. */
  invitation: boolean;
  /** A member was removed and the key rotation hasn't finished: writes are refused meanwhile. */
  rotation: boolean;
};

/** A vault or item whose decrypted content isn't valid, with why. */
export type StoreRefusal = { id: string; reason: CredentialReadRefusalReason };

/** An item as the store keeps it. */
export type StoredItem = { id: string; vaultId: string; item: CredentialItem; deleted: boolean };

/** What `importInto` reports as it goes. */
export type ImportProgress = { done: number; total: number };

/** What `createCredentialStore` takes. */
export type CredentialStoreOptions = {
  client: FolderClient;
  /** The current time, for `updatedAt` and password history (now by default). */
  now?: () => Date;
  /** Items asked for per page (100 by default). */
  pageSize?: number;
};

/** The password manager's store, every value end-to-end encrypted by the folder client. */
export type CredentialStore = {
  vaultList: () => Promise<{ vaults: Vault[]; refused: StoreRefusal[] }>;
  vaultCreate: (input: { name: string; color?: string; description?: string }) => Promise<string>;
  /**
   * The account's default vault (its Personal vault), made with `name` when it has none; never a second one, even
   * when several tabs or devices ensure it at once.
   */
  vaultEnsure: (input: { name: string }) => Promise<Vault>;
  vaultRename: (input: { vaultId: string; name: string; color?: string; description?: string }) => Promise<void>;
  vaultDelete: (input: { vaultId: string }) => Promise<void>;
  itemList: (input: { vaultId: string }) => Promise<{ items: StoredItem[]; refused: StoreRefusal[] }>;
  itemRead: (input: { itemId: string }) => Promise<StoredItem>;
  itemCreate: (input: { vaultId: string; item: CredentialItem }) => Promise<string>;
  itemWrite: (input: { itemId: string; item: CredentialItem }) => Promise<CredentialItem>;
  itemMove: (input: { itemId: string; vaultId: string }) => Promise<void>;
  itemDelete: (input: { itemId: string }) => Promise<void>;
  itemRestore: (input: { itemId: string }) => Promise<void>;
  importInto: (input: {
    result: ImportResult;
    /** Imported vault names to existing vault ids; any other imported vault with items becomes a new vault. */
    vaultIds?: Record<string, string>;
    onProgress?: (progress: ImportProgress) => void;
  }) => Promise<{ created: number; vaults: { name: string; id: string }[] }>;
  exportAll: () => Promise<{ vaults: ImportedVault[]; refused: StoreRefusal[] }>;
};
