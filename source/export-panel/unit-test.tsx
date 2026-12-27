// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { importBitwarden } from "@sharadox/credential-web-library/bitwarden-import";
import { ExportPanel } from "@sharadox/credential-web-library/export-panel";
import {
  CARD,
  createTestStore,
  LOGIN,
  NOTE,
  refusal,
} from "@sharadox/credential-web-library/test-fixture/credential-data";

afterEach(cleanup);

const draw = async (properties: Partial<React.ComponentProps<typeof ExportPanel>> = {}) => {
  const store = createTestStore();
  store.exportAll.mockResolvedValue({
    vaults: [
      { name: "Personal", items: [LOGIN.item, CARD.item] },
      { name: "Work", items: [NOTE.item] },
    ],
    refused: [],
  });
  const download = vi.fn();
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ExportPanel
          locale="en"
          store={store}
          download={download}
          now={() => new Date("2027-01-04T10:00:00Z")}
          {...properties}
        />
      </ToastProvider>,
    ),
  );
  return { store, download };
};

const press = (name: string, within_: HTMLElement = document.body) =>
  act(async () => fireEvent.click(within(within_).getByRole("button", { name })));

test("Bitwarden JSON: a warning that the file isn't encrypted first, then every vault and item", async () => {
  const { store, download } = await draw();
  await press("Download Bitwarden JSON");
  const dialog = screen.getByRole("dialog", { name: "Download an Unencrypted File?" });
  expect(dialog.textContent).toContain("The file is NOT encrypted");
  expect(within(dialog).getByRole("button", { name: "Not Encrypted" })).toBeTruthy();
  expect(store.exportAll).not.toHaveBeenCalled();
  await press("Download", dialog);
  const file = download.mock.calls[0]![0];
  expect(file.name).toBe("credentials-2027-01-04.json");
  expect(file.mediaType).toBe("application/json");
  const back = importBitwarden(file.content, { vaultName: "Other" });
  expect(back.vaults.map((vault) => [vault.name, vault.items.length])).toEqual([
    ["Personal", 2],
    ["Work", 1],
  ]);
  expect(screen.getByText("Downloaded 3 items.")).toBeTruthy();
});

test("Google CSV: the logins alone; refused items are said; Cancel downloads nothing", async () => {
  const { store, download } = await draw();
  await press("Download Google CSV");
  await press("Cancel");
  expect(download).not.toHaveBeenCalled();
  store.exportAll.mockResolvedValueOnce({
    vaults: [{ name: "Personal", items: [LOGIN.item, CARD.item] }],
    refused: [{ id: "x", reason: "invalid" }],
  });
  await press("Download Google CSV");
  await press("Download", screen.getByRole("dialog"));
  const file = download.mock.calls[0]![0];
  expect(file.name).toBe("credentials-2027-01-04.csv");
  expect(file.content.split(/\r?\n/)[1]).toContain("Bank of Lisbon");
  expect(screen.getByText("Downloaded 1 item.")).toBeTruthy();
  expect(screen.getByText("1 item couldn't be read and was left out.")).toBeTruthy();
});

test("a refused export says why; by default the file is saved by the browser", async () => {
  const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  const { store } = await draw({ download: undefined, now: undefined });
  store.exportAll.mockRejectedValueOnce(refusal("unauthorized"));
  await press("Download Bitwarden JSON");
  await press("Download", screen.getByRole("dialog"));
  expect(screen.getByRole("alert").textContent).toContain("Sign in again to go on.");
  await press("Download Bitwarden JSON");
  await press("Download", screen.getByRole("dialog"));
  expect(create).toHaveBeenCalled();
  vi.restoreAllMocks();
});

test("the warning closes with its close button", async () => {
  const { download } = await draw();
  await press("Download Google CSV");
  await press("Close");
  expect(download).not.toHaveBeenCalled();
});

test("several items left out are counted", async () => {
  const { store } = await draw();
  store.exportAll.mockResolvedValueOnce({
    vaults: [{ name: "Personal", items: [LOGIN.item] }],
    refused: [
      { id: "x", reason: "invalid" },
      { id: "y", reason: "invalid" },
    ],
  });
  await press("Download Google CSV");
  await press("Download", screen.getByRole("dialog"));
  expect(screen.getByText(/^2 items couldn't be read/)).toBeTruthy();
});
