import { useEffect, useState } from "react";
import { createFolderClient } from "@sharadox/end-to-end-encryption-web-library/folder-client";
import { createTestFolderServer } from "@sharadox/end-to-end-encryption-web-library/test-folder-server";
import { Button } from "@sharadox/interface-web-library/button";
import { useToast } from "@sharadox/interface-web-library/toast";
import { createCredentialItem } from "@sharadox/credential-web-library/credential-item";
import { createCredentialStore } from "@sharadox/credential-web-library/credential-store";
import { explainCredentialError, itemCountText } from "@sharadox/credential-web-library/credential-words";
import { VaultRotationNotice } from "@sharadox/credential-web-library/vault-rotation-notice";
import type { FolderClient } from "@sharadox/end-to-end-encryption-web-library/folder-client/type";
import type { CredentialStore, Vault } from "@sharadox/credential-web-library/credential-store/type";

const ADDRESS = "https://credentials.example";

/** A member of the vault: their folder client and store, and the vault as they first see it. */
type Member = { client: FolderClient; store: CredentialStore; vaultId: string; shown: Shown };

/** A vault shared with a sharer, a reader and a friend whose account is then deleted: the vault waits for a key. */
const setUp = async () => {
  const server = createTestFolderServer();
  const people = {
    sharer: await server.addAccount("sharer"),
    reader: await server.addAccount("reader"),
    friend: await server.addAccount("friend"),
  };
  const clientOf = (person: keyof typeof people) =>
    createFolderClient({
      address: ADDRESS,
      token: people[person].token,
      fetch: server.fetch,
      identity: people[person].identity,
    });
  const sharer = clientOf("sharer");
  const vaultId = await createCredentialStore({ client: sharer }).vaultCreate({ name: "Family" });
  for (const [person, permission] of [
    ["reader", { write: true, delete: true, share: false }],
    ["friend", { write: true, delete: true, share: true }],
  ] as const) {
    await sharer.memberAdd({ folderId: vaultId, identifier: person, permission });
    await clientOf(person).memberAccept({ folderId: vaultId });
  }
  server.deleteMember("friend");
  const memberOf = async (client: FolderClient): Promise<Member> => {
    const store = createCredentialStore({ client });
    return { client, store, vaultId, shown: await read(store, vaultId) };
  };
  return { sharer: await memberOf(sharer), reader: await memberOf(clientOf("reader")) };
};

/** One member's view of the vault as it is now: the vault and its item count. */
type Shown = { vault: Vault; count: number };

/** Reads one member's view of the vault. */
const read = async (store: CredentialStore, vaultId: string): Promise<Shown> => ({
  vault: (await store.vaultList()).vaults.find((entry) => entry.id === vaultId)!,
  count: (await store.itemList({ vaultId })).items.length,
});

/** One member's view of the vault: the notice, its item count and Add Item. */
function MemberView({ label, member }: { label: string; member: Member }) {
  const { notify } = useToast();
  const { client, store, vaultId } = member;
  const [shown, setShown] = useState(member.shown);
  const load = async () => setShown(await read(store, vaultId));
  const add = async () => {
    try {
      await store.itemCreate({ vaultId, item: createCredentialItem({ kind: "note", name: "Alarm Code" }) });
      await load();
    } catch (refused) {
      notify(explainCredentialError(refused, "en"), "error");
    }
  };
  return (
    <section aria-label={label} style={{ display: "grid", gap: 16 }}>
      <VaultRotationNotice locale="en" client={client} vault={shown.vault} onRotated={() => void load()} />
      <p>{itemCountText(shown.count, "en")}</p>
      <Button type="button" look="secondary" icon="plus" onClick={() => void add()}>
        Add Item
      </Button>
    </section>
  );
}

/** A vault someone left, as a member who shares it and one who can't see it, on the in-memory folder server. */
export default function VaultRotationNoticeFixture() {
  const [members, setMembers] = useState<Awaited<ReturnType<typeof setUp>> | null>(null);
  useEffect(() => {
    void setUp().then(setMembers);
  }, []);
  if (!members) return null;
  return (
    <>
      <MemberView label="Sharer" member={members.sharer} />
      <MemberView label="Reader" member={members.reader} />
    </>
  );
}
