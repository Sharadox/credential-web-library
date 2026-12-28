// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { VaultShareDialog } from "@sharadox/credential-web-library/vault-share-dialog";
import { refusal, VAULTS, vaultOf } from "@sharadox/credential-web-library/test-fixture/credential-data";
import type { FolderClient, Member } from "@sharadox/end-to-end-encryption-web-library/folder-client/type";
import type { Vault } from "@sharadox/credential-web-library/credential-store/type";

afterEach(cleanup);

const NONE = { write: false, delete: false, share: false };
const memberOf = (member: Partial<Member> & { id: string; identifier: string }): Member => ({
  kind: "account",
  encryptionPublicKey: "e",
  signingPublicKey: "s",
  permission: NONE,
  owner: false,
  invitation: false,
  former: false,
  fingerprint: "3F2A 91C0 0000 1111 2222 3333 4444 5555",
  ...member,
});
const MEMBERS = [
  memberOf({ id: "m-owner", identifier: "ana", owner: true, permission: { write: true, delete: true, share: true } }),
  memberOf({ id: "m-rui", identifier: "rui", permission: { write: true, delete: false, share: false } }),
  memberOf({ id: "m-agent", identifier: "agent", kind: "access", invitation: true }),
  memberOf({ id: "m-gone", identifier: "gone", former: true }),
  // A member whose account was deleted: its keys stay, with no name.
  { ...memberOf({ id: "m-anonymous", identifier: "" }), kind: "anonymous", identifier: null, former: true },
];

const clientOf = () =>
  ({
    memberList: vi.fn(async () => MEMBERS),
    memberAdd: vi.fn(async () => ({ fingerprint: "AAAA BBBB CCCC DDDD EEEE FFFF 0000 1111" })),
    memberSet: vi.fn(async () => {}),
    memberRemove: vi.fn(async () => {}),
    memberAccept: vi.fn(async () => {}),
    folderRotate: vi.fn(async () => {}),
  }) as unknown as { [Key in keyof FolderClient]: ReturnType<typeof vi.fn> } & FolderClient;

const MARTA = { accountId: "account-marta", fingerprint: "9999 8888 7777 6666 5555 4444 3333 2222" };

const draw = async (vault: Vault = VAULTS[0]!, locale: "en" | "pt" = "en") => {
  const client = clientOf();
  const resolveAccount = vi.fn(async (identifier: string) => (identifier === "marta" ? MARTA : null));
  const onClose = vi.fn();
  const onChanged = vi.fn();
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <VaultShareDialog
          locale={locale}
          client={client}
          resolveAccount={resolveAccount}
          vault={vault}
          open
          onClose={onClose}
          onChanged={onChanged}
        />
      </ToastProvider>,
    ),
  );
  return { client, resolveAccount, onClose, onChanged };
};

const member = (identifier: string) => screen.getByRole("group", { name: identifier });
const press = (name: string, scope: HTMLElement = document.body) =>
  act(async () => fireEvent.click(within(scope).getByRole("button", { name })));

test("lists the members with their fingerprints and permissions, former ones left out", async () => {
  const { client } = await draw();
  expect(screen.getByRole("dialog", { name: "Share Personal" })).toBeTruthy();
  expect(client.memberList).toHaveBeenCalledWith({ folderId: "personal" });
  expect(member("ana").textContent).toContain("Owner");
  expect(member("ana").textContent).toContain("3F2A 91C0");
  expect(member("agent").textContent).toContain("Agent");
  expect(member("agent").textContent).toContain("Invited");
  expect(screen.queryByRole("group", { name: "gone" })).toBeNull();
  const write = within(member("rui")).getByRole("checkbox", { name: "Write for rui" }) as HTMLInputElement;
  expect(write.checked).toBe(true);
  expect((within(member("ana")).getByRole("checkbox", { name: "Write for ana" }) as HTMLInputElement).disabled).toBe(
    true,
  );
  expect(within(member("ana")).queryByRole("button", { name: "Remove ana" })).toBeNull();
});

test("an account is found by its Identifier, its fingerprint compared, then added by its account id", async () => {
  const { client, resolveAccount, onChanged } = await draw();
  fireEvent.change(screen.getByRole("textbox", { name: "Identifier" }), { target: { value: " marta " } });
  await act(async () => fireEvent.click(screen.getByRole("checkbox", { name: "Write" })));
  await press("Add a Member");
  expect(resolveAccount).toHaveBeenCalledWith("marta");
  expect(client.memberAdd).not.toHaveBeenCalled();
  const shown = screen.getByRole("group", { name: "Fingerprint of marta" });
  expect(shown.textContent).toContain(MARTA.fingerprint);
  expect(screen.getByText(/before you add them/)).toBeTruthy();
  await press("Cancel");
  expect(screen.queryByRole("group", { name: "Fingerprint of marta" })).toBeNull();
  await press("Add a Member");
  await press("Add marta");
  expect(client.memberAdd).toHaveBeenCalledWith({
    folderId: "personal",
    identifier: "account-marta",
    kind: "account",
    permission: { write: true, delete: false, share: false },
  });
  expect(screen.getByText("Invitation sent to marta.")).toBeTruthy();
  expect(screen.queryByRole("group", { name: "Fingerprint of marta" })).toBeNull();
  expect(onChanged).toHaveBeenCalled();
});

test("an Identifier with no account is said on the field, and nothing is added", async () => {
  const { client } = await draw();
  fireEvent.change(screen.getByRole("textbox", { name: "Identifier" }), { target: { value: "nobody" } });
  await press("Add a Member");
  expect(screen.getByText("No account with that Identifier.")).toBeTruthy();
  expect(client.memberAdd).not.toHaveBeenCalled();
});

test("a failed lookup is said; the members failing to load again leaves an empty list", async () => {
  const { client, resolveAccount } = await draw();
  resolveAccount.mockRejectedValueOnce(refusal("unauthorized"));
  fireEvent.change(screen.getByRole("textbox", { name: "Identifier" }), { target: { value: "marta" } });
  await press("Add a Member");
  expect(screen.getByRole("alert").textContent).toContain("Sign in again to go on.");
  client.memberList.mockRejectedValueOnce(refusal("forbidden"));
  await press("Add a Member");
  await press("Add marta");
  expect(screen.queryByRole("group", { name: "rui" })).toBeNull();
});

test("adds a member with the permissions chosen, then shows their fingerprint to compare", async () => {
  const { client, onChanged } = await draw();
  expect(screen.getByText("They'll be able to read everything in this vault.")).toBeTruthy();
  await press("Add a Member");
  expect(screen.getByText("Enter their identifier.")).toBeTruthy();
  fireEvent.change(screen.getByRole("textbox", { name: "Identifier" }), { target: { value: " marta " } });
  await act(async () => fireEvent.click(screen.getByRole("checkbox", { name: "Write" })));
  await act(async () => fireEvent.click(screen.getByRole("checkbox", { name: "Share" })));
  await act(async () => fireEvent.click(screen.getByRole("checkbox", { name: "An Agent's Access" })));
  await press("Add a Member");
  expect(client.memberAdd).toHaveBeenCalledWith({
    folderId: "personal",
    identifier: "marta",
    kind: "access",
    permission: { write: true, delete: false, share: true },
  });
  expect(screen.getByText("Invitation sent to marta.")).toBeTruthy();
  const shown = screen.getByRole("group", { name: "Fingerprint of marta" });
  expect(shown.textContent).toContain("AAAA BBBB CCCC DDDD EEEE FFFF 0000 1111");
  expect(client.memberList).toHaveBeenCalledTimes(2);
  expect(onChanged).toHaveBeenCalled();
});

test("a refused member is said, the form kept", async () => {
  const { client } = await draw();
  client.memberAdd.mockRejectedValueOnce(refusal("not-found"));
  fireEvent.change(screen.getByRole("textbox", { name: "Identifier" }), { target: { value: "marta" } });
  await press("Add a Member");
  await press("Add marta");
  expect(screen.getByRole("alert").textContent).toContain("That is no longer there.");
  expect((screen.getByRole("textbox", { name: "Identifier" }) as HTMLInputElement).value).toBe("marta");
});

test("a permission changes at once, and goes back when refused", async () => {
  const { client } = await draw();
  const box = () => within(member("rui")).getByRole("checkbox", { name: "Delete for rui" }) as HTMLInputElement;
  await act(async () => fireEvent.click(box()));
  expect(client.memberSet).toHaveBeenCalledWith({
    folderId: "personal",
    memberId: "m-rui",
    permission: { write: true, delete: true, share: false },
  });
  expect(box().checked).toBe(true);
  expect(screen.getByText("Permissions saved.")).toBeTruthy();
  client.memberSet.mockRejectedValueOnce(refusal("forbidden"));
  await act(async () => fireEvent.click(box()));
  expect(box().checked).toBe(true);
  expect(screen.getByRole("alert").textContent).toContain("You aren't allowed to do that in this vault.");
});

test("Remove warns that the key changes, then removes; Cancel keeps them; a refusal brings them back", async () => {
  const { client, onChanged } = await draw();
  await press("Remove rui", member("rui"));
  expect(member("rui").textContent).toContain("the vault gets a new one");
  await press("Cancel", member("rui"));
  expect(client.memberRemove).not.toHaveBeenCalled();
  client.memberRemove.mockRejectedValueOnce(refusal("forbidden"));
  await press("Remove rui", member("rui"));
  await press("Remove", member("rui"));
  expect(member("rui")).toBeTruthy();
  expect(screen.getByRole("alert").textContent).toContain("You aren't allowed to do that in this vault.");
  await press("Remove rui", member("rui"));
  await press("Remove", member("rui"));
  expect(client.memberRemove).toHaveBeenLastCalledWith({ folderId: "personal", memberId: "m-rui" });
  expect(screen.queryByRole("group", { name: "rui" })).toBeNull();
  expect(screen.getByText("rui removed. The vault's key was changed.")).toBeTruthy();
  expect(onChanged).toHaveBeenCalled();
});

test("without the share permission the list is read-only", async () => {
  await draw(VAULTS[2]!);
  expect(screen.getByText("Only members allowed to share can add or change members.")).toBeTruthy();
  expect(screen.queryByRole("textbox", { name: "Identifier" })).toBeNull();
  expect((within(member("rui")).getByRole("checkbox", { name: "Write for rui" }) as HTMLInputElement).disabled).toBe(
    true,
  );
  expect(screen.queryByRole("button", { name: "Remove rui" })).toBeNull();
});

test("a vault someone left: member changes wait for its new key; Renew Key here opens them again", async () => {
  const { client, onChanged } = await draw(vaultOf({ id: "family", name: "Family", rotation: true }));
  expect(screen.getByRole("heading", { name: "Someone Left This Vault" })).toBeTruthy();
  expect(screen.queryByRole("textbox", { name: "Identifier" })).toBeNull();
  expect(screen.queryByText("Only members allowed to share can add or change members.")).toBeNull();
  expect((within(member("rui")).getByRole("checkbox", { name: "Write for rui" }) as HTMLInputElement).disabled).toBe(
    true,
  );
  expect(screen.queryByRole("button", { name: "Remove rui" })).toBeNull();
  await press("Renew Key");
  expect(client.folderRotate).toHaveBeenCalledWith({ folderId: "family" });
  expect(onChanged).toHaveBeenCalled();
  expect(screen.queryByRole("heading", { name: "Someone Left This Vault" })).toBeNull();
  expect(screen.getByRole("textbox", { name: "Identifier" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Remove rui" })).toBeTruthy();
});

test("a vault someone left, to a member who can't share: Waiting for a New Key, the list read-only", async () => {
  await draw(vaultOf({ id: "family", name: "Family", rotation: true, owner: false, permission: NONE }), "pt");
  expect(screen.getByRole("heading", { name: "À Espera de uma Nova Chave" })).toBeTruthy();
  expect(screen.getByText("Só os membros que podem partilhar adicionam ou alteram membros.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Renovar Chave" })).toBeNull();
});

test("an invitation: its members to compare, and Accept", async () => {
  const { client, onClose, onChanged } = await draw(VAULTS[3]!);
  expect(screen.getByRole("dialog", { name: "Accept Team?" })).toBeTruthy();
  expect(member("ana").textContent).toContain("3F2A 91C0");
  await press("Accept");
  expect(client.memberAccept).toHaveBeenCalledWith({ folderId: "team" });
  expect(screen.getByText("Vault accepted.")).toBeTruthy();
  expect(onChanged).toHaveBeenCalled();
  expect(onClose).toHaveBeenCalled();
});

test("an invitation whose members can't be read yet still offers Accept; a refused Accept is said", async () => {
  const client = clientOf();
  client.memberList.mockRejectedValueOnce(refusal("forbidden"));
  client.memberAccept.mockRejectedValueOnce(refusal("conflict"));
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <VaultShareDialog
          locale="en"
          client={client}
          resolveAccount={async () => null}
          vault={vaultOf({ id: "t", name: "T", invitation: true })}
          open
          onClose={() => {}}
        />
      </ToastProvider>,
    ),
  );
  expect(screen.queryByRole("alert")).toBeNull();
  await press("Accept");
  expect(screen.getByRole("alert").textContent).toContain("Someone changed this at the same time.");
});

test("a list that can't be read says so; closed, nothing is asked", async () => {
  const client = clientOf();
  client.memberList.mockRejectedValueOnce(refusal("forbidden"));
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <VaultShareDialog
          locale="pt"
          client={client}
          resolveAccount={async () => null}
          vault={VAULTS[0]!}
          open
          onClose={() => {}}
        />
        <VaultShareDialog
          locale="pt"
          client={client}
          resolveAccount={async () => null}
          vault={VAULTS[1]!}
          open={false}
          onClose={() => {}}
        />
      </ToastProvider>,
    ),
  );
  expect(screen.getByRole("alert").textContent).toContain("Não pode fazer isso neste cofre.");
  expect(client.memberList).toHaveBeenCalledTimes(1);
});

test("account members are shown by their handle, looked up by account id once each; agents and unknown ones by id", async () => {
  const client = clientOf();
  client.memberList.mockResolvedValue([
    memberOf({ id: "m-owner", identifier: "account-ana", owner: true }),
    memberOf({ id: "m-rui", identifier: "account-rui" }),
    memberOf({ id: "m-left", identifier: "account-left" }),
    memberOf({ id: "m-agent", identifier: "access-7", kind: "access" }),
  ]);
  const resolveHandle = vi.fn(async (accountId: string) => {
    if (accountId === "account-left") throw refusal("not-found");
    return accountId === "account-ana" ? "ana" : accountId === "account-rui" ? "rui" : null;
  });
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <VaultShareDialog
          locale="en"
          client={client}
          resolveAccount={async () => null}
          resolveHandle={resolveHandle}
          vault={VAULTS[0]!}
          open
          onClose={() => {}}
        />
      </ToastProvider>,
    ),
  );
  expect(member("ana").textContent).toContain("Owner");
  expect(within(member("rui")).getByRole("checkbox", { name: "Write for rui" })).toBeTruthy();
  expect(member("account-left")).toBeTruthy();
  expect(member("access-7").textContent).toContain("Agent");
  expect(resolveHandle.mock.calls.map(([id]) => id).sort()).toEqual(["account-ana", "account-left", "account-rui"]);
  expect(screen.queryByRole("alert")).toBeNull();
});

test("too many lookups: the person is told to wait", async () => {
  const { resolveAccount } = await draw();
  resolveAccount.mockRejectedValueOnce(refusal("rate-limited"));
  fireEvent.change(screen.getByRole("textbox", { name: "Identifier" }), { target: { value: "marta" } });
  await press("Add a Member");
  expect(screen.getByRole("alert").textContent).toContain("Too many lookups. Wait a minute, then try again.");
});
