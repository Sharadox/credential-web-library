// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ImportPanel } from "@sharadox/credential-web-library/import-panel";
import { createTestStore, refusal, VAULTS } from "@sharadox/credential-web-library/test-fixture/credential-data";
import type { ImportProgress } from "@sharadox/credential-web-library/credential-store/type";

afterEach(cleanup);

const GOOGLE = [
  "name,url,username,password,note",
  "Bank,https://bank.example,ana,secret1,",
  "Shop,https://shop.example,ana,secret2,",
  ",,,,",
].join("\n");

const BITWARDEN = JSON.stringify({
  encrypted: false,
  folders: [{ id: "f1", name: "Personal" }],
  items: [
    { type: 1, name: "Mail", folderId: "f1", login: { username: "ana", password: "p", uris: [] } },
    { type: 2, name: "Old", folderId: null, deletedDate: "2026-01-01T00:00:00Z", secureNote: { type: 0 } },
  ],
});

const draw = async (properties: Partial<React.ComponentProps<typeof ImportPanel>> = {}) => {
  const store = createTestStore();
  const onImported = vi.fn();
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ImportPanel locale="en" store={store} vaults={VAULTS} onImported={onImported} {...properties} />
      </ToastProvider>,
    ),
  );
  return { store, onImported };
};

const choose = async (source: string) => {
  fireEvent.click(screen.getByRole("combobox", { name: "From" }));
  await act(async () => fireEvent.click(screen.getByRole("option", { name: source })));
};
const upload = async (content: string | Uint8Array, name: string) => {
  const file = new File([content as BlobPart], name);
  await act(async () => fireEvent.change(screen.getByLabelText("Export File"), { target: { files: [file] } }));
  // Reading the file takes a few turns of the event loop.
  for (let turn = 0; turn < 20; turn++) await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
};

test("a Google file: its vault and count, what is left out and why, imported into a new vault with progress", async () => {
  const { store, onImported } = await draw();
  expect(screen.getByText("Delete the Export File")).toBeTruthy();
  expect(screen.queryByLabelText("Export File")).toBeNull();
  await choose("Google Passwords (CSV)");
  await upload(GOOGLE, "Chrome Passwords.csv");
  expect(screen.getByText("Imported: 2 items")).toBeTruthy();
  expect(screen.getByText("Entry 3: it had nothing in it")).toBeTruthy();
  expect(screen.getByRole("combobox", { name: "Where Imported Goes" }).textContent).toBe("A New Vault, “Imported”");
  let progress: (value: ImportProgress) => void = () => {};
  let finish: () => void = () => {};
  store.importInto.mockImplementationOnce(({ onProgress }) => {
    progress = onProgress;
    return new Promise((resolve) => (finish = () => resolve({ created: 2, vaults: [{ name: "Imported", id: "v" }] })));
  });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Import 2 Items" })));
  const call = store.importInto.mock.calls[0]![0];
  expect(call.vaultIds).toEqual({});
  expect(call.result.vaults[0].items).toHaveLength(2);
  await act(async () => progress({ done: 1, total: 2 }));
  expect(screen.getByRole("progressbar", { name: "Importing" })).toBeTruthy();
  expect(screen.getByText("1 of 2")).toBeTruthy();
  await act(async () => finish());
  expect(screen.getByText("Imported 2 items.")).toBeTruthy();
  expect(onImported).toHaveBeenCalledWith({ created: 2, vaults: [{ name: "Imported", id: "v" }] });
  expect(screen.queryByText("Imported: 2 items")).toBeNull();
});

test("a Bitwarden file into the vault of the same name, or another chosen", async () => {
  const { store } = await draw();
  await choose("Bitwarden (JSON)");
  await upload(BITWARDEN, "bitwarden.json");
  expect(screen.getByText("Personal: 1 item")).toBeTruthy();
  expect(screen.getByText("Entry 2, Old: it was in the trash")).toBeTruthy();
  const destination = screen.getByRole("combobox", { name: "Where Personal Goes" });
  expect(destination.textContent).toBe("Personal");
  fireEvent.click(destination);
  expect(screen.queryByRole("option", { name: "Family" })).toBeNull();
  await act(async () => fireEvent.click(screen.getByRole("option", { name: "Work" })));
  store.importInto.mockResolvedValueOnce({ created: 1, vaults: [{ name: "Personal", id: "work" }] });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Import 1 Item" })));
  expect(store.importInto.mock.calls[0]![0].vaultIds).toEqual({ Personal: "work" });
  expect(screen.getByText("Imported 1 item.")).toBeTruthy();
});

test("a Proton Pass export, read from its bytes", async () => {
  await draw();
  await choose("Proton Pass (ZIP, JSON or CSV)");
  const data = readFileSync("source/proton-pass-import/test-fixture/data.json");
  await upload(new Uint8Array(data), "data.json");
  expect(screen.getByRole("button", { name: /^Import \d+ Items?$/ })).toBeTruthy();
});

test("an encrypted export, a file with nothing in it, and a refused import each say so", async () => {
  const { store } = await draw();
  await choose("Bitwarden (JSON)");
  await upload(JSON.stringify({ encrypted: true }), "bitwarden.json");
  expect(screen.getByText("This export is encrypted. Export again without a password.")).toBeTruthy();
  await upload(JSON.stringify({ encrypted: false, items: [] }), "empty.json");
  expect(screen.getByText("The file has no items to import.")).toBeTruthy();
  await upload(BITWARDEN, "bitwarden.json");
  store.importInto.mockRejectedValueOnce(refusal("forbidden"));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Import 1 Item" })));
  expect(screen.getByRole("alert").textContent).toContain("You aren't allowed to do that in this vault.");
  expect(screen.getByRole("button", { name: "Import 1 Item" })).toBeTruthy();
});

test("choosing another source starts again; no file chosen changes nothing; while vaults load, only new vaults", async () => {
  await draw({ vaults: undefined });
  await choose("Bitwarden (JSON)");
  await upload(BITWARDEN, "bitwarden.json");
  expect(
    within(screen.getByRole("combobox", { name: "Where Personal Goes" })).getByText("A New Vault, “Personal”"),
  ).toBeTruthy();
  await act(async () => fireEvent.change(screen.getByLabelText("Export File"), { target: { files: [] } }));
  expect(screen.getByText("Personal: 1 item")).toBeTruthy();
  await choose("Google Passwords (CSV)");
  expect(screen.queryByText("Personal: 1 item")).toBeNull();
});
