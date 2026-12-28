// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { VaultRotationNotice } from "@sharadox/credential-web-library/vault-rotation-notice";
import { refusal, vaultOf } from "@sharadox/credential-web-library/test-fixture/credential-data";
import type { Vault } from "@sharadox/credential-web-library/credential-store/type";
import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

afterEach(cleanup);

const READER = { write: true, delete: true, share: false };
const LEFT = vaultOf({ id: "family", name: "Family", rotation: true });

const draw = async (vault: Vault, locale: CredentialLocale = "en", folderRotate = vi.fn(async () => {})) => {
  const onRotated = vi.fn();
  const element = (shown: Vault) => (
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      <VaultRotationNotice locale={locale} client={{ folderRotate }} vault={shown} onRotated={onRotated} />
    </ToastProvider>
  );
  const view = await act(async () => render(element(vault)));
  return { folderRotate, onRotated, rerender: (shown: Vault) => act(async () => view.rerender(element(shown))) };
};

const renew = (name = "Renew Key") => act(async () => fireEvent.click(screen.getByRole("button", { name })));

test("a vault someone left, to a member who shares it: why, and Renew Key", async () => {
  await draw(LEFT);
  expect(screen.getByRole("heading", { name: "Someone Left This Vault" })).toBeTruthy();
  expect(screen.getByText("Give it a new key so they can't read anything added next.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Renew Key" })).toBeTruthy();
  expect(screen.queryByText("Waiting for a New Key")).toBeNull();
});

test("in Portuguese too", async () => {
  await draw(LEFT, "pt");
  expect(screen.getByRole("heading", { name: "Alguém Saiu Deste Cofre" })).toBeTruthy();
  expect(screen.getByText("Dê-lhe uma nova chave para que não leia nada do que for adicionado a seguir.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Renovar Chave" })).toBeTruthy();
});

test("Renew Key gives the vault its new key, with a spinner meanwhile; then the notice goes and the parent reloads", async () => {
  let finish = () => {};
  const folderRotate = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
  const { onRotated, rerender } = await draw(LEFT, "en", folderRotate);
  await renew();
  expect(folderRotate).toHaveBeenCalledWith({ folderId: "family" });
  const button = screen.getByRole("button", { name: "Renewing…" });
  expect(button.getAttribute("aria-busy")).toBe("true");
  await act(async () => finish());
  expect(screen.queryByRole("heading", { name: "Someone Left This Vault" })).toBeNull();
  expect(screen.getByText("The vault has a new key.")).toBeTruthy();
  expect(onRotated).toHaveBeenCalledOnce();
  // The reloaded vault has its key; another member leaving later shows the notice again.
  await rerender({ ...LEFT, rotation: false });
  expect(screen.queryByRole("heading", { name: "Someone Left This Vault" })).toBeNull();
  await rerender({ ...LEFT });
  expect(screen.getByRole("heading", { name: "Someone Left This Vault" })).toBeTruthy();
});

test("a refused renewal says why and keeps the notice, to try again", async () => {
  const folderRotate = vi.fn(async () => Promise.reject(refusal("forbidden")));
  const { onRotated } = await draw(LEFT, "en", folderRotate);
  await renew();
  expect(screen.getByText("You aren't allowed to do that in this vault.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Renew Key" })).toBeTruthy();
  expect(onRotated).not.toHaveBeenCalled();
});

test("a member who can't share waits for the new key, with nothing to press", async () => {
  await draw({ ...LEFT, permission: READER });
  expect(screen.getByRole("heading", { name: "Waiting for a New Key" })).toBeTruthy();
  expect(
    screen.getByText(
      "Someone left this vault. You can read it, and you can add to it again once a member who shares it renews its key.",
    ),
  ).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
  cleanup();
  await draw({ ...LEFT, permission: READER }, "pt");
  expect(screen.getByRole("heading", { name: "À Espera de uma Nova Chave" })).toBeTruthy();
  expect(
    screen.getByText(
      "Alguém saiu deste cofre. Pode lê-lo, e poderá voltar a adicionar quando um membro que o partilha renovar a sua chave.",
    ),
  ).toBeTruthy();
});

test("an invitation can't renew yet, even with the share permission: it waits", async () => {
  await draw({ ...LEFT, invitation: true });
  expect(screen.getByRole("heading", { name: "Waiting for a New Key" })).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

test("a vault with its key shows nothing", async () => {
  await draw(vaultOf({ id: "family", name: "Family" }));
  expect(document.body.textContent).toBe("");
});
