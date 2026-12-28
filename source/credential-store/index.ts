import { FolderApiError } from "@sharadox/end-to-end-encryption-web-library/folder-api-error";
import { z } from "zod";
import type { Folder, Item } from "@sharadox/end-to-end-encryption-web-library/folder-client/type";
import { parseCredentialItem } from "@sharadox/credential-web-library/credential-item";
import { CredentialItemError } from "@sharadox/credential-web-library/credential-item-error";
import type {
  CredentialItem,
  CredentialItemRefusalReason,
} from "@sharadox/credential-web-library/credential-item/type";
import type {
  CredentialStore,
  CredentialStoreOptions,
  StoredItem,
  StoreRefusal,
  Vault,
  VaultMetadata,
} from "@sharadox/credential-web-library/credential-store/type";

/** The vault metadata format this library writes and reads. */
export const VAULT_METADATA_VERSION = 1;

/** How many earlier passwords a login keeps, newest first. */
export const PASSWORD_HISTORY_LIMIT = 20;

const VAULT_METADATA = z.object({
  version: z.literal(VAULT_METADATA_VERSION),
  name: z.string(),
  color: z.string().optional(),
  description: z.string().optional(),
});

type Parsed<Value> = { ok: true; value: Value } | { ok: false; reason: CredentialItemRefusalReason };

const parseVault = (folder: Folder): Parsed<Vault> => {
  const metadata = folder.metadata as { version?: unknown };
  if (typeof metadata?.version === "number" && metadata.version > VAULT_METADATA_VERSION) {
    return { ok: false, reason: "unsupported-version" };
  }
  const result = VAULT_METADATA.safeParse(metadata);
  if (!result.success) return { ok: false, reason: "invalid" };
  const { name, color = null, description = null } = result.data;
  const { id, permission, owner, invitation, rotation } = folder;
  return {
    ok: true,
    value: { id, name, color, description, permission, owner, default: folder.default, invitation, rotation },
  };
};

const parseItem = (entry: Item): Parsed<StoredItem> => {
  const parsed = parseCredentialItem(entry.content);
  if (!parsed.ok) return { ok: false, reason: parsed.reason };
  return { ok: true, value: { id: entry.id, vaultId: entry.folderId, item: parsed.item, deleted: entry.deleted } };
};

const checked = (item: CredentialItem): CredentialItem => {
  const parsed = parseCredentialItem(item);
  if (!parsed.ok) throw new CredentialItemError(parsed.reason);
  return parsed.item;
};

const metadataOf = ({ name, color, description }: Omit<VaultMetadata, "version">): VaultMetadata => ({
  version: VAULT_METADATA_VERSION,
  name,
  ...(color === undefined ? {} : { color }),
  ...(description === undefined ? {} : { description }),
});

/**
 * The password manager's store over a folder client (`@sharadox/end-to-end-encryption-web-library/folder-client`):
 * vaults are folders, items are folder items holding a credential item's JSON, everything end-to-end encrypted,
 * signed and checked by the client, so a server that changes a ciphertext or a key wrap is refused (the call
 * rejects). Content that decrypts but isn't a valid vault or item comes back as a refusal instead of failing the
 * whole list. Items are checked (`parseCredentialItem`, sizes included) before anything is sent. A create, write or
 * move into a vault waiting for its next key (`rotation`: a member left) is refused with a `FolderApiError` whose
 * reason is `rotation` (409), until a member who may share gives it one (`client.folderRotate`). Platform-neutral:
 * the same store runs in a browser, an extension, a phone app or an agent.
 *
 * @example
 * const store = createCredentialStore({ client: createFolderClient({ address, identity }) });
 * const vault = await store.vaultEnsure({ name: translate("vault.personal") });
 * await store.itemCreate({ vaultId: vault.id, item: createCredentialItem({ kind: "login", name: "Bank" }) });
 */
export function createCredentialStore({
  client,
  now = () => new Date(),
  pageSize = 100,
}: CredentialStoreOptions): CredentialStore {
  const vaultList = async () => {
    const vaults: Vault[] = [];
    const refused: StoreRefusal[] = [];
    for (const folder of await client.folderList()) {
      const parsed = parseVault(folder);
      if (parsed.ok) vaults.push(parsed.value);
      else refused.push({ id: folder.id, reason: parsed.reason });
    }
    return { vaults, refused };
  };

  // The server answers a write to a vault waiting for its next key as any other conflict: a conflict on a vault whose
  // list entry says so is refused as `rotation` instead, so the words say what to do.
  const rotationChecked = async <Value>(vaultId: string, perform: () => Promise<Value>): Promise<Value> => {
    try {
      return await perform();
    } catch (error) {
      if (!(error instanceof FolderApiError) || error.reason !== "conflict") throw error;
      const folders = await client.folderList().catch(() => []);
      if (folders.some((folder) => folder.id === vaultId && folder.rotation)) throw new FolderApiError(409, "rotation");
      throw error;
    }
  };

  const vaultCreate: CredentialStore["vaultCreate"] = (input) => client.folderCreate({ metadata: metadataOf(input) });

  const itemList: CredentialStore["itemList"] = async ({ vaultId }) => {
    const items: StoredItem[] = [];
    const refused: StoreRefusal[] = [];
    let cursor: string | undefined;
    do {
      const page = await client.itemList({ folderId: vaultId, cursor, limit: pageSize });
      for (const entry of page.items) {
        const parsed = parseItem(entry);
        if (parsed.ok) items.push(parsed.value);
        else refused.push({ id: entry.id, reason: parsed.reason });
      }
      cursor = page.nextCursor ?? undefined;
    } while (cursor);
    return { items, refused };
  };

  const itemRead: CredentialStore["itemRead"] = async ({ itemId }) => {
    const parsed = parseItem(await client.itemRead({ itemId }));
    if (!parsed.ok) throw new CredentialItemError(parsed.reason);
    return parsed.value;
  };

  const itemCreate: CredentialStore["itemCreate"] = async ({ vaultId, item }) => {
    const content = checked(item);
    return rotationChecked(vaultId, () => client.itemCreate({ folderId: vaultId, content }));
  };

  return {
    vaultList,
    vaultCreate,
    // The account's one default vault: another tab or device making it at the same moment is refused with
    // `default-exists`, and the list then has the one there is.
    vaultEnsure: async ({ name }) => {
      const kept = (await vaultList()).vaults.find((vault) => vault.default);
      if (kept) return kept;
      try {
        await client.folderCreate({ metadata: metadataOf({ name }), default: true });
      } catch (error) {
        if (!(error instanceof FolderApiError) || error.reason !== "default-exists") throw error;
      }
      return (await vaultList()).vaults.find((vault) => vault.default)!;
    },
    vaultRename: ({ vaultId, ...metadata }) =>
      client.folderRename({ folderId: vaultId, metadata: metadataOf(metadata) }),
    vaultDelete: ({ vaultId }) => client.folderDelete({ folderId: vaultId }),
    itemList,
    itemRead,
    itemCreate,
    itemWrite: async ({ itemId, item }) => {
      checked(item);
      const { vaultId, item: old } = await itemRead({ itemId });
      const time = now().toISOString();
      const next = { ...item, createdAt: old.createdAt, updatedAt: time } as CredentialItem;
      if (next.kind === "login" && old.kind === "login" && old.password !== "" && old.password !== next.password) {
        next.passwordHistory = [{ password: old.password, changedAt: time }, ...next.passwordHistory].slice(
          0,
          PASSWORD_HISTORY_LIMIT,
        );
      }
      const content = checked(next);
      await rotationChecked(vaultId, () => client.itemWrite({ itemId, content }));
      return next;
    },
    itemMove: ({ itemId, vaultId }) => rotationChecked(vaultId, () => client.itemMove({ itemId, folderId: vaultId })),
    itemDelete: ({ itemId }) => client.itemDelete({ itemId }),
    itemRestore: ({ itemId }) => client.itemRestore({ itemId }),
    importInto: async ({ result, vaultIds = {}, onProgress = () => {} }) => {
      const vaults = result.vaults.filter((vault) => vault.items.length > 0);
      const total = vaults.reduce((sum, vault) => sum + vault.items.length, 0);
      let done = 0;
      onProgress({ done, total });
      const placed: { name: string; id: string }[] = [];
      for (const vault of vaults) {
        const id = vaultIds[vault.name] ?? (await vaultCreate({ name: vault.name }));
        placed.push({ name: vault.name, id });
        for (const item of vault.items) {
          await itemCreate({ vaultId: id, item });
          done += 1;
          onProgress({ done, total });
        }
      }
      return { created: done, vaults: placed };
    },
    exportAll: async () => {
      const listed = await vaultList();
      const refused = [...listed.refused];
      const vaults = [];
      for (const vault of listed.vaults.filter((entry) => !entry.invitation)) {
        const items = await itemList({ vaultId: vault.id });
        refused.push(...items.refused);
        vaults.push({
          name: vault.name,
          items: items.items.filter((entry) => !entry.deleted).map((entry) => entry.item),
        });
      }
      return { vaults, refused };
    },
  };
}
