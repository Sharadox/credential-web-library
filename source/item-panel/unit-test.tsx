// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ItemPanel } from "@sharadox/credential-web-library/item-panel";
import { createTestClipboard } from "@sharadox/credential-web-library/test-fixture/clipboard";
import {
  CARD,
  createTestStore,
  IDENTITY,
  LOGIN,
  NOTE,
  refusal,
  VAULTS,
} from "@sharadox/credential-web-library/test-fixture/credential-data";
import type { CardItem, LoginItem } from "@sharadox/credential-web-library/credential-item/type";
import type { StoredItem } from "@sharadox/credential-web-library/credential-store/type";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const draw = async (item: StoredItem | undefined, properties: Partial<React.ComponentProps<typeof ItemPanel>> = {}) => {
  const store = createTestStore();
  const clipboard = createTestClipboard();
  const onEdit = vi.fn();
  const onChange = vi.fn();
  const download = vi.fn();
  const view = await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ItemPanel
          locale="en"
          store={store}
          item={item}
          vaults={VAULTS}
          back={{ href: "/items" }}
          onEdit={onEdit}
          onChange={onChange}
          clipboard={clipboard}
          download={download}
          {...properties}
        />
      </ToastProvider>,
    ),
  );
  return { store, clipboard, onEdit, onChange, download, ...view };
};

const press = (name: string) => act(async () => fireEvent.click(screen.getByRole("button", { name })));
const more = async (name: string) => {
  await press("More Actions");
  await act(async () => fireEvent.click(screen.getByRole("menuitem", { name })));
};

test("a login: heading, kind, vault, dates and the full badge; its fields, secrets masked until shown", async () => {
  const { container, onEdit } = await draw(LOGIN);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Bank of Lisbon");
  expect(screen.getByRole("link", { name: /Items/ }).getAttribute("href")).toBe("/items");
  expect(container.textContent).toContain("Login");
  expect(container.textContent).toContain("In Personal");
  expect(container.textContent).toContain("Created Jan 4, 2027");
  expect(screen.getAllByText("End-to-End Encrypted").length).toBeGreaterThan(0);
  expect(screen.getByRole("group", { name: "Username" }).textContent).toContain("ana");
  expect(screen.getByRole("group", { name: "Email" }).textContent).toContain("ana@example.com");
  expect(container.textContent).not.toContain("hunter2");
  expect(container.textContent).not.toContain("lighthouse");
  expect(container.textContent).not.toContain("older-secret");
  await press("Show Password");
  expect(screen.getByRole("group", { name: "Password" }).textContent).toContain("hunter2");
  expect(screen.getByRole("group", { name: "Customer Number" }).textContent).toContain("123");
  await press("Show Memorable Word");
  expect(container.textContent).toContain("lighthouse");
  const link = screen.getByRole("link", { name: "https://bank.example" });
  expect(link.getAttribute("target")).toBe("_blank");
  expect(screen.getByRole("group", { name: "Web Address 2" }).textContent).toContain("android://bank.app");
  expect(screen.getByRole("group", { name: "One-Time Password" })).toBeTruthy();
  expect(screen.getByRole("group", { name: "Note" }).textContent).toContain("Branch in Faro");
  await press("Edit");
  expect(onEdit).toHaveBeenCalled();
});

test("copying a password schedules its clearing", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const { clipboard } = await draw(LOGIN, { clipboardClearAfter: 10_000 });
  await press("Copy Password");
  expect(clipboard.held()).toBe("hunter2");
  expect(screen.getByText("Copied. Clears in 10 s.")).toBeTruthy();
  await act(async () => vi.advanceTimersByTimeAsync(10_000));
  expect(clipboard.held()).toBe("");
});

test("its password history and attachments, each in its own tab", async () => {
  const { container, download } = await draw(LOGIN);
  await act(async () => fireEvent.click(screen.getByRole("tab", { name: /Password History/ })));
  const history = screen.getByRole("group", { name: "Password Until Dec 1, 2026" });
  expect(history.textContent).not.toContain("older-secret");
  await act(async () => fireEvent.click(within(history).getByRole("button", { name: /^Show/ })));
  expect(container.textContent).toContain("older-secret");
  await act(async () => fireEvent.click(screen.getByRole("tab", { name: /Attachments/ })));
  expect(container.textContent).toContain("3 B");
  await press("Download contract.pdf");
  expect(download).toHaveBeenCalledWith({
    name: "contract.pdf",
    mediaType: "application/pdf",
    content: new Uint8Array([1, 2, 3]),
  });
});

test("attachments download as files by default", async () => {
  const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:file");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  await draw(LOGIN, { download: undefined });
  await act(async () => fireEvent.click(screen.getByRole("tab", { name: /Attachments/ })));
  await press("Download contract.pdf");
  expect(create).toHaveBeenCalled();
  expect(click).toHaveBeenCalled();
  vi.restoreAllMocks();
});

test("a card and an identity show their values; empty ones and empty tabs are left out", async () => {
  const { container } = await draw(CARD);
  expect(container.textContent).not.toContain("4111111111111234");
  expect(container.textContent).not.toContain("987");
  expect(screen.getByRole("group", { name: "Expiry" }).textContent).toContain("04/2030");
  expect(screen.getByRole("group", { name: "Brand" }).textContent).toContain("Visa");
  expect(screen.getByRole("group", { name: "Cardholder Name" }).textContent).toContain("Ana Silva");
  expect(screen.getByRole("button", { name: "Show PIN" })).toBeTruthy();
  expect(screen.queryByRole("tab", { name: /Password History/ })).toBeNull();
  expect(screen.queryByRole("group", { name: "Note" })).toBeNull();
  cleanup();
  await draw(IDENTITY);
  expect(screen.getByRole("group", { name: "Tax Number" }).textContent).toContain("123456789");
  expect(screen.getByRole("group", { name: "City" }).textContent).toContain("Faro");
  expect(screen.queryByRole("group", { name: "Company" })).toBeNull();
  cleanup();
  await draw({ ...CARD, item: { ...(CARD.item as CardItem), expiryMonth: "", expiryYear: "2031", brand: "newbrand" } });
  expect(screen.getByRole("group", { name: "Expiry" }).textContent).toContain("2031");
  expect(screen.getByRole("group", { name: "Brand" }).textContent).toContain("newbrand");
});

test("a note, with nothing but its text", async () => {
  await draw(NOTE);
  expect(screen.getByRole("group", { name: "Note" }).textContent).toContain("Front door: 4321");
  expect(screen.queryByRole("tab", { name: /Attachments/ })).toBeNull();
});

test("Delete moves it to the trash at once, then says so", async () => {
  const { store, onChange, container } = await draw(LOGIN);
  await more("Delete");
  const dialog = screen.getByRole("dialog", { name: "Move to the Trash?" });
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Move to Trash" })));
  expect(store.itemDelete).toHaveBeenCalledWith({ itemId: "login-1" });
  expect(container.textContent).toContain("In the Trash");
  expect(screen.getByText("Moved to the trash.")).toBeTruthy();
  expect(onChange).toHaveBeenCalledWith({ ...LOGIN, deleted: true });
});

test("a refused change goes back, with a notification saying why", async () => {
  const { store, onChange, container } = await draw(LOGIN);
  let refuse: (error: unknown) => void = () => {};
  store.itemDelete.mockImplementationOnce(() => new Promise((_, reject) => (refuse = reject)));
  await more("Delete");
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Move to Trash" })));
  expect(container.textContent).toContain("In the Trash");
  await act(async () => refuse(refusal("forbidden")));
  expect(container.textContent).not.toContain("In the Trash");
  expect(screen.getByRole("alert").textContent).toContain("You aren't allowed to do that in this vault.");
  expect(onChange).not.toHaveBeenCalled();
});

test("Move: to another vault it may write to, at once", async () => {
  const { store, onChange, container } = await draw(LOGIN);
  await more("Move");
  const dialog = screen.getByRole("dialog", { name: "Move to Another Vault" });
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Move" })));
  expect(store.itemMove).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole("combobox", { name: "Vault" }));
  expect(within(dialog).queryByRole("option", { name: "Family" })).toBeNull();
  expect(within(dialog).queryByRole("option", { name: "Personal" })).toBeNull();
  fireEvent.click(within(dialog).getByRole("option", { name: "Work" }));
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Move" })));
  expect(store.itemMove).toHaveBeenCalledWith({ itemId: "login-1", vaultId: "work" });
  expect(container.textContent).toContain("In Work");
  expect(screen.getByText("Moved to Work.")).toBeTruthy();
  expect(onChange).toHaveBeenCalledWith({ ...LOGIN, vaultId: "work" });
  await press("Close");
});

test("an item in the trash: Restore instead of Edit", async () => {
  const { store, onChange, container } = await draw({ ...LOGIN, deleted: true });
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  await press("Restore");
  await act(async () =>
    fireEvent.click(
      within(screen.getByRole("dialog", { name: "Restore This Item?" })).getByRole("button", { name: "Restore" }),
    ),
  );
  expect(store.itemRestore).toHaveBeenCalledWith({ itemId: "login-1" });
  expect(container.textContent).not.toContain("In the Trash");
  expect(onChange).toHaveBeenCalledWith(LOGIN);
  expect(screen.getByText("Restored.")).toBeTruthy();
});

test("Restore from More Actions too, and Cancel leaves it", async () => {
  const { store } = await draw({ ...LOGIN, deleted: true });
  await more("Restore");
  await press("Cancel");
  expect(store.itemRestore).not.toHaveBeenCalled();
});

test("a read-only vault: no Edit, Move or Delete; no other vault to move to says so", async () => {
  await draw({ ...LOGIN, vaultId: "family" });
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  expect(screen.queryByRole("button", { name: "More Actions" })).toBeNull();
  cleanup();
  await draw(LOGIN, { vaults: VAULTS.slice(0, 1) });
  await more("Move");
  expect(screen.getByText("There is no other vault you can write to.")).toBeTruthy();
  expect((screen.getByRole("button", { name: "Move" }) as HTMLButtonElement).disabled).toBe(true);
});

test("a vault someone left, waiting for its new key: no Edit, Move, Delete or Restore, even with every permission", async () => {
  const rotating = VAULTS.map((vault) => (vault.id === "personal" ? { ...vault, rotation: true } : vault));
  await draw(LOGIN, { vaults: rotating });
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  expect(screen.queryByRole("button", { name: "More Actions" })).toBeNull();
  cleanup();
  await draw({ ...LOGIN, deleted: true }, { vaults: rotating });
  expect(screen.queryByRole("button", { name: "Restore" })).toBeNull();
  expect(screen.queryByRole("button", { name: "More Actions" })).toBeNull();
});

test("without onEdit there is no Edit; a skeleton while the item is on its way", async () => {
  await draw(LOGIN, { onEdit: undefined, back: undefined });
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  cleanup();
  await draw(undefined);
  expect(screen.getByRole("status", { name: "Loading the item…" })).toBeTruthy();
});

test("a new item from the parent replaces the one shown", async () => {
  const { rerender, store } = await draw(LOGIN);
  rerender(
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      <ItemPanel locale="en" store={store} item={NOTE} vaults={VAULTS} />
    </ToastProvider>,
  );
  expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Alarm Code");
  expect(screen.getByText("In Work")).toBeTruthy();
});

test("a vault it may write to but not delete from: Move, never Delete", async () => {
  await draw(LOGIN, {
    vaults: [{ ...VAULTS[0]!, permission: { write: true, delete: false, share: false } }, VAULTS[1]!],
  });
  await press("More Actions");
  expect(screen.getByRole("menuitem", { name: "Move" })).toBeTruthy();
  expect(screen.queryByRole("menuitem", { name: "Delete" })).toBeNull();
});

test("passkeys in their own tab, never their keys; the dialogs close without changing anything", async () => {
  const passkey = {
    relyingPartyIdentifier: "bank.example",
    relyingPartyName: "",
    userName: "ana",
    userHandle: "aGFuZGxl",
    credentialIdentifier: "Y3JlZA",
    privateKey: "c2VjcmV0LWtleQ",
    signCount: 0,
    discoverable: true,
    createdAt: "2026-11-01T00:00:00.000Z",
  };
  const { store, container } = await draw({ ...LOGIN, item: { ...(LOGIN.item as LoginItem), passkeys: [passkey] } });
  await act(async () => fireEvent.click(screen.getByRole("tab", { name: /Passkeys/ })));
  expect(container.textContent).toContain("Passkey for bank.example");
  expect(container.textContent).not.toContain("c2VjcmV0LWtleQ");
  const close = (title: string) =>
    act(async () =>
      fireEvent.click(within(screen.getByRole("dialog", { name: title })).getByRole("button", { name: "Close" })),
    );
  await more("Delete");
  await close("Move to the Trash?");
  await more("Move");
  await close("Move to Another Vault");
  cleanup();
  await draw({ ...LOGIN, deleted: true });
  await press("Restore");
  await close("Restore This Item?");
  expect(store.itemDelete).not.toHaveBeenCalled();
});

test("each web address of a login: a link opening in a new tab, with its own copy button", async () => {
  const { clipboard } = await draw(LOGIN);
  const first = screen.getByRole("group", { name: "Web Address 1" });
  const link = within(first).getByRole("link", { name: "https://bank.example" });
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.getAttribute("rel")).toContain("noopener");
  await act(async () => fireEvent.click(within(first).getByRole("button", { name: "Copy Web Address 1" })));
  expect(clipboard.held()).toBe("https://bank.example");
  const second = screen.getByRole("group", { name: "Web Address 2" });
  expect(within(second).queryByRole("link")).toBeNull();
  expect(second.textContent).toContain("android://bank.app");
  cleanup();
  await draw({ ...LOGIN, item: { ...LOGIN.item, urls: ["bank.example"] } as typeof LOGIN.item });
  expect(
    within(screen.getByRole("group", { name: "Web Address" }))
      .getByRole("link", { name: "bank.example" })
      .getAttribute("href"),
  ).toBe("https://bank.example");
});

test("a login's password has Check for Leaks under it, asked only when pressed; other kinds have none", async () => {
  const breachCheck = vi.fn(async () => ({ breached: true, count: 3 }));
  await draw(LOGIN, { breachCheck });
  expect(breachCheck).not.toHaveBeenCalled();
  await press("Check for Leaks");
  expect(breachCheck).toHaveBeenCalledWith("hunter2");
  expect(screen.getAllByRole("status").some((status) => status.textContent === "Found in 3 leaks: change it.")).toBe(
    true,
  );
  cleanup();
  await draw(CARD, { breachCheck });
  expect(screen.queryByRole("button", { name: "Check for Leaks" })).toBeNull();
});
