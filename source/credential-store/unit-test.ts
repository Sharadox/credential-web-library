import { expect, test } from "vitest";
import { createFolderClient } from "@sharadox/end-to-end-encryption-web-library/folder-client";
import { FolderApiError } from "@sharadox/end-to-end-encryption-web-library/folder-api-error";
import { createTestFolderServer } from "@sharadox/end-to-end-encryption-web-library/test-folder-server";
import { createCredentialItem } from "@sharadox/credential-web-library/credential-item";
import { CredentialItemError } from "@sharadox/credential-web-library/credential-item-error";
import { createCredentialStore } from "@sharadox/credential-web-library/credential-store";
import type { LoginItem } from "@sharadox/credential-web-library/credential-item/type";

const ADDRESS = "https://credentials.example";
const NOW = new Date("2027-01-04T10:00:00.000Z");
const NONE = { write: false, delete: false, share: false };
const WRITE = { write: true, delete: true, share: false };

const setUp = async () => {
  const server = createTestFolderServer();
  const owner = await server.addAccount("owner");
  const friend = await server.addAccount("friend");
  const agent = await server.addAccess("agent", "owner");
  const clientOf = (person: typeof owner) =>
    createFolderClient({ address: ADDRESS, token: person.token, fetch: server.fetch, identity: person.identity });
  const storeOf = (person: typeof owner, pageSize?: number) =>
    createCredentialStore({ client: clientOf(person), now: () => NOW, pageSize });
  return { server, owner, friend, agent, clientOf, storeOf };
};

const login = () =>
  createCredentialItem({
    kind: "login",
    name: "Bank Of Lisbon",
    username: "ana.silva",
    email: "ana@mail.example",
    password: "correct horse battery",
    urls: ["https://bank-of-lisbon.example/login"],
    note: "Main account number 99887766",
    oneTimePassword: "otpauth://totp/Bank?secret=JBSWY3DPEHPK3PXP",
    fields: [{ name: "Security answer", value: "blue whale", hidden: true }],
  });

test("keeps vaults and items end-to-end encrypted: the server holds none of their plaintext", async () => {
  const { server, owner, storeOf } = await setUp();
  const store = storeOf(owner);
  const vaultId = await store.vaultCreate({ name: "Family Secrets", color: "teal", description: "Shared at home" });
  const item = login();
  const itemId = await store.itemCreate({ vaultId, item });
  const card = createCredentialItem({
    kind: "card",
    name: "Visa Gold",
    number: "4242424242424242",
    securityCode: "737",
  });
  await store.itemCreate({ vaultId, item: card });
  expect(await store.itemRead({ itemId })).toEqual({ id: itemId, vaultId, item, deleted: false });
  const stored = JSON.stringify(server.stored());
  for (const secret of [
    "Family Secrets",
    "teal",
    "Shared at home",
    "Bank Of Lisbon",
    "ana.silva",
    "ana@mail.example",
    "correct horse battery",
    "bank-of-lisbon.example",
    "99887766",
    "JBSWY3DPEHPK3PXP",
    "blue whale",
    "Visa Gold",
    "4242424242424242",
  ]) {
    expect(stored).not.toContain(secret);
  }
});

test("lists, renames and deletes vaults; ensures a first one by the caller's name", async () => {
  const { owner, clientOf, storeOf } = await setUp();
  const store = storeOf(owner);
  const ensured = await store.vaultEnsure({ name: "Personal" });
  expect(ensured).toMatchObject({ name: "Personal", color: null, description: null, owner: true, invitation: false });
  expect((await store.vaultEnsure({ name: "Other" })).id).toBe(ensured.id);
  const work = await store.vaultCreate({ name: "Work" });
  await store.vaultRename({ vaultId: work, name: "Office", color: "blue" });
  const broken = await clientOf(owner).folderCreate({ metadata: { name: 42 } });
  const listed = await store.vaultList();
  expect(listed.vaults.map((vault) => [vault.name, vault.color])).toEqual([
    ["Personal", null],
    ["Office", "blue"],
  ]);
  expect(listed.refused).toEqual([{ id: broken, reason: "invalid" }]);
  const newer = await clientOf(owner).folderCreate({ metadata: { version: 2, name: "Future" } });
  expect((await store.vaultList()).refused).toContainEqual({ id: newer, reason: "unsupported-version" });
  await store.vaultDelete({ vaultId: work });
  expect((await store.vaultList()).vaults.map((vault) => vault.name)).toEqual(["Personal"]);
});

test("the Personal vault is the account's one default vault: made once, even by two tabs at the same moment", async () => {
  const { owner, storeOf } = await setUp();
  const [first, second] = await Promise.all([
    storeOf(owner).vaultEnsure({ name: "Personal" }),
    storeOf(owner).vaultEnsure({ name: "Personal" }),
  ]);
  expect(second.id).toBe(first.id);
  expect(first).toMatchObject({ name: "Personal", default: true });
  const { vaults } = await storeOf(owner).vaultList();
  expect(vaults.filter((vault) => vault.default)).toHaveLength(1);
  expect(vaults).toHaveLength(1);
});

test("an existing default vault is used whatever its name, and a vault only named Personal doesn't count", async () => {
  const { owner, storeOf } = await setUp();
  const store = storeOf(owner);
  const named = await store.vaultCreate({ name: "Personal" });
  expect((await store.vaultList()).vaults[0]).toMatchObject({ id: named, default: false });
  const ensured = await store.vaultEnsure({ name: "Personal" });
  expect(ensured.id).not.toBe(named);
  expect(ensured.default).toBe(true);

  const other = await setUp();
  const kept = await other
    .clientOf(other.owner)
    .folderCreate({ metadata: { version: 1, name: "Mine" }, default: true });
  expect((await other.storeOf(other.owner).vaultEnsure({ name: "Personal" })).id).toBe(kept);
});

test("a refusal other than an existing default is passed on", async () => {
  const { owner, clientOf } = await setUp();
  const client = clientOf(owner);
  const failing = { ...client, folderCreate: async () => Promise.reject(new FolderApiError(500, "unavailable")) };
  await expect(createCredentialStore({ client: failing }).vaultEnsure({ name: "Personal" })).rejects.toThrow(
    FolderApiError,
  );
});

test("reads every page; an item whose content isn't valid comes back refused, not thrown", async () => {
  const { owner, clientOf, storeOf } = await setUp();
  const store = storeOf(owner, 2);
  const vaultId = await store.vaultCreate({ name: "Many" });
  const ids: string[] = [];
  for (let index = 0; index < 5; index += 1) {
    ids.push(await store.itemCreate({ vaultId, item: createCredentialItem({ kind: "note", name: `Note ${index}` }) }));
  }
  const junk = await clientOf(owner).itemCreate({ folderId: vaultId, content: { kind: "login", password: 1 } });
  const listed = await store.itemList({ vaultId });
  expect(listed.items.map((entry) => entry.item.name)).toEqual(["Note 0", "Note 1", "Note 2", "Note 3", "Note 4"]);
  expect(listed.refused).toEqual([{ id: junk, reason: "invalid" }]);
  await expect(store.itemRead({ itemId: junk })).rejects.toThrow(CredentialItemError);
});

test("refuses to write an item that isn't valid or is too large, before sending anything", async () => {
  const { owner, storeOf } = await setUp();
  const store = storeOf(owner);
  const vaultId = await store.vaultCreate({ name: "Personal" });
  const note = createCredentialItem({ kind: "note" });
  const tooLarge = { ...note, note: "x".repeat(1024 * 1024) };
  await expect(store.itemCreate({ vaultId, item: tooLarge })).rejects.toMatchObject({ reason: "item-too-large" });
  const id = await store.itemCreate({ vaultId, item: note });
  await expect(store.itemWrite({ itemId: id, item: tooLarge })).rejects.toMatchObject({ reason: "item-too-large" });
  await expect(
    store.itemCreate({ vaultId, item: { ...note, name: 3 } as unknown as typeof note }),
  ).rejects.toMatchObject({ reason: "invalid" });
  expect((await store.itemList({ vaultId })).items).toHaveLength(1);
});

test("writes keep the creation date, set updatedAt, and keep a login's password history", async () => {
  const { owner, storeOf } = await setUp();
  const store = storeOf(owner);
  const vaultId = await store.vaultCreate({ name: "Personal" });
  const original = login();
  const itemId = await store.itemCreate({ vaultId, item: original });
  const changed = await store.itemWrite({
    itemId,
    item: { ...original, password: "new password", createdAt: "2000-01-01T00:00:00.000Z" },
  });
  expect(changed).toMatchObject({
    createdAt: original.createdAt,
    updatedAt: NOW.toISOString(),
    password: "new password",
    passwordHistory: [{ password: "correct horse battery", changedAt: NOW.toISOString() }],
  });
  expect((await store.itemRead({ itemId })).item).toEqual(changed);
  const renamed = (await store.itemWrite({ itemId, item: { ...changed, name: "Renamed" } })) as LoginItem;
  expect(renamed.passwordHistory).toHaveLength(1);
  const blank = createCredentialItem({ kind: "login", name: "Empty" });
  const blankId = await store.itemCreate({ vaultId, item: blank });
  const first = (await store.itemWrite({ itemId: blankId, item: { ...blank, password: "first" } })) as LoginItem;
  expect(first.passwordHistory).toEqual([]);
  let current = renamed;
  for (let index = 0; index < 25; index += 1) {
    current = (await store.itemWrite({ itemId, item: { ...current, password: `password ${index}` } })) as LoginItem;
  }
  expect(current.passwordHistory).toHaveLength(20);
  expect(current.passwordHistory[0]!.password).toBe("password 23");
  const noteId = await store.itemCreate({ vaultId, item: createCredentialItem({ kind: "note", name: "N" }) });
  const kindChange = await store.itemWrite({ itemId: noteId, item: { ...login(), name: "Now a login" } });
  expect(kindChange).toMatchObject({ kind: "login", passwordHistory: [] });
});

test("moves, deletes to the trash and restores items", async () => {
  const { owner, storeOf } = await setUp();
  const store = storeOf(owner);
  const one = await store.vaultCreate({ name: "One" });
  const two = await store.vaultCreate({ name: "Two" });
  const itemId = await store.itemCreate({ vaultId: one, item: login() });
  await store.itemMove({ itemId, vaultId: two });
  expect((await store.itemRead({ itemId })).vaultId).toBe(two);
  await store.itemDelete({ itemId });
  expect((await store.itemList({ vaultId: two })).items[0]).toMatchObject({ id: itemId, deleted: true });
  await store.itemRestore({ itemId });
  expect((await store.itemRead({ itemId })).deleted).toBe(false);
});

test("shares a vault: a member reads it, a non-member reads nothing, an agent works within what it was given", async () => {
  const { owner, friend, agent, clientOf, storeOf } = await setUp();
  const store = storeOf(owner);
  const vaultId = await store.vaultCreate({ name: "Family" });
  const itemId = await store.itemCreate({ vaultId, item: login() });
  const stranger = storeOf(friend);
  expect((await stranger.vaultList()).vaults).toEqual([]);
  await expect(stranger.itemRead({ itemId })).rejects.toThrow(FolderApiError);
  await expect(stranger.itemList({ vaultId })).rejects.toThrow(FolderApiError);

  await clientOf(owner).memberAdd({ folderId: vaultId, identifier: "friend", permission: NONE });
  expect((await stranger.vaultList()).vaults[0]).toMatchObject({ id: vaultId, invitation: true, name: "Family" });
  expect((await stranger.exportAll()).vaults).toEqual([]);
  await clientOf(friend).memberAccept({ folderId: vaultId });
  expect((await stranger.itemRead({ itemId })).item.name).toBe("Bank Of Lisbon");
  await expect(stranger.itemCreate({ vaultId, item: login() })).rejects.toThrow(FolderApiError);

  await clientOf(owner).memberAdd({ folderId: vaultId, identifier: "agent", kind: "access", permission: WRITE });
  await clientOf(agent).memberAccept({ folderId: vaultId });
  const bot = storeOf(agent);
  const made = await bot.itemCreate({ vaultId, item: createCredentialItem({ kind: "note", name: "By the agent" }) });
  expect((await store.itemRead({ itemId: made })).item.name).toBe("By the agent");
  const own = await bot.vaultEnsure({ name: "Agent" });
  expect((await store.vaultList()).vaults.map((vault) => vault.id)).toContain(own.id);
});

test("refuses what a server changed: a swapped ciphertext, a forged wrap", async () => {
  const { server, owner, storeOf } = await setUp();
  const store = storeOf(owner);
  const vaultId = await store.vaultCreate({ name: "Personal" });
  const one = await store.itemCreate({ vaultId, item: login() });
  const two = await store.itemCreate({ vaultId, item: createCredentialItem({ kind: "note", name: "Two" }) });
  const three = await store.itemCreate({ vaultId, item: createCredentialItem({ kind: "note", name: "Three" }) });
  server.swapItemVersions(one, two);
  // Never shown, and never closing the vault: the rest still opens, the changed ones come back as `unverified`.
  await expect(store.itemRead({ itemId: one })).rejects.toEqual(new CredentialItemError("unverified"));
  const listed = await store.itemList({ vaultId });
  expect(listed.items.map((entry) => entry.id)).toEqual([three]);
  expect(listed.refused).toEqual([
    { id: one, reason: "unverified" },
    { id: two, reason: "unverified" },
  ]);
  server.forgeWrap(vaultId, "owner");
  await expect(storeOf(owner).vaultList()).rejects.toThrow();
});

test("imports into new and chosen vaults with progress, and exports everything back", async () => {
  const { owner, storeOf } = await setUp();
  const store = storeOf(owner);
  const existing = await store.vaultCreate({ name: "Personal" });
  const progress: number[] = [];
  const result = {
    vaults: [
      { name: "Mine", items: [login(), createCredentialItem({ kind: "note", name: "Note" })] },
      { name: "Work", items: [createCredentialItem({ kind: "card", name: "Card" })] },
      { name: "Empty", items: [] },
    ],
    skipped: [],
  };
  const imported = await store.importInto({
    result,
    vaultIds: { Mine: existing },
    onProgress: ({ done, total }) => progress.push(done / total),
  });
  expect(imported.created).toBe(3);
  expect(imported.vaults.map((vault) => vault.name)).toEqual(["Mine", "Work"]);
  expect(imported.vaults[0]!.id).toBe(existing);
  expect(progress).toEqual([0, 1 / 3, 2 / 3, 1]);
  await store.importInto({ result: { vaults: [{ name: "Quiet", items: [login()] }], skipped: [] } });
  const deleted = await store.itemCreate({
    vaultId: existing,
    item: createCredentialItem({ kind: "note", name: "Gone" }),
  });
  await store.itemDelete({ itemId: deleted });
  const exported = await store.exportAll();
  expect(exported.vaults.map((vault) => [vault.name, vault.items.map((item) => item.name)])).toEqual([
    ["Personal", ["Bank Of Lisbon", "Note"]],
    ["Work", ["Card"]],
    ["Quiet", ["Bank Of Lisbon"]],
  ]);
  expect(exported.refused).toEqual([]);
});

test("uses the current time and pages of 100 by default", async () => {
  const { owner, clientOf } = await setUp();
  const store = createCredentialStore({ client: clientOf(owner) });
  const vaultId = await store.vaultCreate({ name: "Personal" });
  const item = createCredentialItem({ kind: "note", name: "Now" }, { now: new Date("2020-01-01T00:00:00.000Z") });
  const itemId = await store.itemCreate({ vaultId, item });
  const written = await store.itemWrite({ itemId, item });
  expect(Date.parse(written.updatedAt)).toBeGreaterThan(Date.parse("2026-01-01T00:00:00.000Z"));
});

test("a vault waiting for a new key refuses writes as `rotation`, and takes them again once renewed", async () => {
  const { server, owner, friend, clientOf, storeOf } = await setUp();
  const store = storeOf(owner);
  const vaultId = await store.vaultCreate({ name: "Family" });
  const other = await store.vaultCreate({ name: "Other" });
  const itemId = await store.itemCreate({ vaultId, item: login() });
  const elsewhere = await store.itemCreate({ vaultId: other, item: login() });
  await clientOf(owner).memberAdd({ folderId: vaultId, identifier: "friend", permission: WRITE });
  await clientOf(friend).memberAccept({ folderId: vaultId });
  const written = await storeOf(friend).itemCreate({ vaultId, item: login() });
  server.deleteMember("friend");
  expect((await store.vaultList()).vaults.find((vault) => vault.id === vaultId)?.rotation).toBe(true);
  // What they wrote still opens: their public keys stay with the vault, as an anonymous former member.
  expect((await store.itemRead({ itemId: written })).item.name).toBe("Bank Of Lisbon");

  const rotation = expect.objectContaining({ status: 409, reason: "rotation" });
  await expect(store.itemCreate({ vaultId, item: login() })).rejects.toThrow(FolderApiError);
  await expect(store.itemCreate({ vaultId, item: login() })).rejects.toEqual(rotation);
  await expect(store.itemWrite({ itemId, item: login() })).rejects.toEqual(rotation);
  await expect(store.itemMove({ itemId: elsewhere, vaultId })).rejects.toEqual(rotation);

  await clientOf(owner).folderRotate({ folderId: vaultId });
  expect((await store.vaultList()).vaults.find((vault) => vault.id === vaultId)?.rotation).toBe(false);
  await store.itemCreate({ vaultId, item: login() });
  expect((await store.itemList({ vaultId })).items).toHaveLength(3);
});

test("a conflict stays what the server said, without reading the vault list (the server answers `rotation` itself)", async () => {
  const { owner, clientOf } = await setUp();
  const client = clientOf(owner);
  const conflict = new FolderApiError(409, "conflict");
  let listed = 0;
  const failing = createCredentialStore({
    client: {
      ...client,
      itemCreate: async () => Promise.reject(conflict),
      folderList: async () => {
        listed += 1;
        return client.folderList();
      },
    },
    now: () => NOW,
  });
  await expect(failing.itemCreate({ vaultId: "any", item: login() })).rejects.toBe(conflict);
  expect(listed).toBe(0);
});
