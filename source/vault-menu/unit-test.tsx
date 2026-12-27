// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { VaultMenu } from "@sharadox/credential-web-library/vault-menu";
import {
  createTestStore,
  refusal,
  VAULTS,
  vaultOf,
} from "@sharadox/credential-web-library/test-fixture/credential-data";

afterEach(cleanup);

const draw = async (properties: Partial<React.ComponentProps<typeof VaultMenu>> = {}) => {
  const store = createTestStore();
  const onVaultCreated = vi.fn();
  const onInvitationOpen = vi.fn();
  const view = await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <VaultMenu
          locale="en"
          store={store}
          vaults={VAULTS}
          counts={{ personal: 3, work: 1 }}
          selectedVaultId="work"
          vaultHref={(vaultId) => (vaultId === null ? "/all" : `/vault/${vaultId}`)}
          onVaultCreated={onVaultCreated}
          onInvitationOpen={onInvitationOpen}
          {...properties}
        />
      </ToastProvider>,
    ),
  );
  return { store, onVaultCreated, onInvitationOpen, ...view };
};

test("lists every vault with its count, the chosen one marked, and invitations apart", async () => {
  const { onInvitationOpen } = await draw();
  const own = screen.getByRole("list", { name: "Your Vaults" });
  expect(
    within(own)
      .getByRole("link", { name: /All Items/ })
      .getAttribute("href"),
  ).toBe("/all");
  expect(within(own).getByRole("link", { name: /All Items/ }).textContent).toContain("4");
  expect(within(own).getByRole("link", { name: /Personal/ }).textContent).toContain("3");
  expect(within(own).getByRole("link", { name: /Work/ }).getAttribute("aria-current")).toBe("page");
  const shared = screen.getByRole("list", { name: "Shared With You" });
  expect(
    within(shared)
      .getByRole("link", { name: /Family/ })
      .getAttribute("href"),
  ).toBe("/vault/family");
  expect(screen.queryByRole("link", { name: /Team/ })).toBeNull();
  expect(screen.getByText("Vaults someone shared with you. Accept one to see what is in it.")).toBeTruthy();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Review Team" })));
  expect(onInvitationOpen).toHaveBeenCalledWith(VAULTS[3]);
});

test("All Items is marked when no vault is chosen; no invitations, no section", async () => {
  await draw({ selectedVaultId: null, vaults: VAULTS.slice(0, 2), counts: undefined });
  expect(screen.getByRole("link", { name: /All Items/ }).getAttribute("aria-current")).toBe("page");
  expect(screen.queryByText("Invitations")).toBeNull();
});

test("a skeleton while the vaults are on their way", async () => {
  await draw({ vaults: undefined });
  expect(screen.getByRole("status", { name: "Loading vaults…" })).toBeTruthy();
});

test("adds a vault: shown at once while it is made, then handed over", async () => {
  const { store, onVaultCreated, rerender } = await draw();
  let finish: (id: string) => void = () => {};
  store.vaultCreate.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Add Vault" })));
  const dialog = screen.getByRole("dialog", { name: "Add a Vault" });
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Add Vault" })));
  expect(within(dialog).getByText("Give the vault a name.")).toBeTruthy();
  fireEvent.change(within(dialog).getByRole("textbox", { name: "Name" }), { target: { value: " Travel " } });
  expect(within(dialog).queryByText("Give the vault a name.")).toBeNull();
  await act(async () => fireEvent.submit(within(dialog).getByRole("textbox", { name: "Name" }).closest("form")!));
  expect(store.vaultCreate).toHaveBeenCalledWith({ name: "Travel" });
  expect(screen.getByText("Travel")).toBeTruthy();
  expect(screen.getByText("Adding…")).toBeTruthy();
  await act(async () => finish("travel"));
  expect(onVaultCreated).toHaveBeenCalledWith("travel");
  expect(screen.getByText("Vault added.")).toBeTruthy();
  expect(screen.getByText("Adding…")).toBeTruthy();
  rerender(
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      <VaultMenu
        locale="en"
        store={store}
        vaults={[...VAULTS, vaultOf({ id: "travel", name: "Travel" })]}
        selectedVaultId={null}
        vaultHref={(vaultId) => `/${vaultId}`}
      />
    </ToastProvider>,
  );
  expect(screen.queryByText("Adding…")).toBeNull();
  expect(screen.getByRole("link", { name: /Travel/ })).toBeTruthy();
});

test("a refused vault goes again, and says why", async () => {
  const { store, onVaultCreated, rerender } = await draw();
  store.vaultCreate.mockRejectedValueOnce(refusal("forbidden"));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Add Vault" })));
  const dialog = screen.getByRole("dialog", { name: "Add a Vault" });
  fireEvent.change(within(dialog).getByRole("textbox", { name: "Name" }), { target: { value: "Travel" } });
  await act(async () => fireEvent.submit(within(dialog).getByRole("textbox", { name: "Name" }).closest("form")!));
  expect(screen.queryByText("Adding…")).toBeNull();
  expect(screen.getByRole("alert").textContent).toContain("You aren't allowed to do that in this vault.");
  expect(onVaultCreated).not.toHaveBeenCalled();
  // Cancel closes the dialog; a created vault that arrives in the list stops showing as pending.
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Add Vault" })[0]!));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Cancel" })));
  rerender(
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      <VaultMenu
        locale="en"
        store={store}
        vaults={[...VAULTS, vaultOf({ id: "new", name: "New" })]}
        selectedVaultId={null}
        vaultHref={(vaultId) => `/${vaultId}`}
      />
    </ToastProvider>,
  );
  expect(screen.getByRole("link", { name: /New/ })).toBeTruthy();
});

test("the Add a Vault dialog closes with its close button", async () => {
  await draw();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Add Vault" })));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Close" })));
  await waitFor(() => expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull());
});

test("two vaults added at once are each handed over on their own", async () => {
  const { store, onVaultCreated } = await draw();
  const finishes: ((id: string) => void)[] = [];
  store.vaultCreate.mockImplementation(() => new Promise((resolve) => finishes.push(resolve)));
  for (const name of ["Travel", "Home"]) {
    await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Add Vault" })[0]!));
    const dialog = screen.getByRole("dialog", { name: "Add a Vault" });
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Name" }), { target: { value: name } });
    await act(async () => fireEvent.submit(within(dialog).getByRole("textbox", { name: "Name" }).closest("form")!));
  }
  await act(async () => finishes[1]!("home"));
  await act(async () => finishes[0]!("travel"));
  expect(onVaultCreated.mock.calls).toEqual([["home"], ["travel"]]);
});
