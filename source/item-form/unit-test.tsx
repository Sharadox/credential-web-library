// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ATTACHMENT_MAXIMUM_SIZE } from "@sharadox/credential-web-library/credential-item";
import { ItemForm } from "@sharadox/credential-web-library/item-form";
import { seededCrypto } from "@sharadox/credential-web-library/test-fixture/seeded-crypto";
import {
  CARD,
  createTestStore,
  IDENTITY,
  LOGIN,
  NOTE,
  refusal,
} from "@sharadox/credential-web-library/test-fixture/credential-data";
import type { CardItem } from "@sharadox/credential-web-library/credential-item/type";
import type { StoredItem } from "@sharadox/credential-web-library/credential-store/type";

afterEach(cleanup);

const NOW = new Date("2027-02-01T08:00:00.000Z");

const draw = async (properties: Partial<React.ComponentProps<typeof ItemForm>> = {}) => {
  const store = createTestStore();
  const onChange = vi.fn();
  const onCancel = vi.fn();
  const view = await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <ItemForm
          locale="en"
          store={store}
          vaultId="personal"
          onChange={onChange}
          onCancel={onCancel}
          now={() => NOW}
          crypto={Object.assign(seededCrypto(5), { randomUUID: () => "attachment-uuid" as const })}
          {...properties}
        />
      </ToastProvider>,
    ),
  );
  return { store, onChange, onCancel, ...view };
};

const field = (name: string) => screen.getByLabelText(name, { selector: "input, textarea" }) as HTMLInputElement;
const type = (name: string, value: string) => act(async () => fireEvent.change(field(name), { target: { value } }));
const press = (name: string) => act(async () => fireEvent.click(screen.getByRole("button", { name })));
const save = () => press("Save");

test("a new login: every value typed, a generated password, an address and a field; shown at once, then saved", async () => {
  const { store, onChange } = await draw();
  expect(screen.getByRole("heading", { name: "Add Login" })).toBeTruthy();
  await type("Name", "Bank");
  await type("Username", "ana");
  await type("Email", "ana@example.com");
  await press("Generate");
  const dialog = screen.getByRole("dialog", { name: "Password Generator" });
  const generated = within(dialog).getByRole("status", { name: "Generated Password" }).textContent!;
  await act(async () => fireEvent.click(within(dialog).getByRole("button", { name: "Use This Password" })));
  expect(field("Password").value).toBe(generated);
  expect(field("Password").type).toBe("password");
  await press("Show Password");
  expect(field("Password").type).toBe("text");
  await press("Hide Password");
  await type("Web Address 1", "bank.example");
  await press("Add Web Address");
  await press("Remove Web Address 2");
  await type("One-Time Password", "GEZDGNBVGY3TQOJQ");
  await press("Add Field");
  await type("Field Name 1", "Customer Number");
  await type("Value 1", "42");
  await act(async () => fireEvent.click(screen.getByRole("checkbox", { name: "Hidden" })));
  await act(async () => fireEvent.click(screen.getByRole("checkbox", { name: "Favorite" })));
  await type("Note", "Branch in Faro");
  let finish: (id: string) => void = () => {};
  store.itemCreate.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
  await save();
  const sent = store.itemCreate.mock.calls[0]![0];
  expect(sent.vaultId).toBe("personal");
  expect(sent.item).toMatchObject({
    kind: "login",
    name: "Bank",
    username: "ana",
    email: "ana@example.com",
    password: generated,
    urls: ["bank.example"],
    oneTimePassword: "GEZDGNBVGY3TQOJQ",
    favorite: true,
    note: "Branch in Faro",
    fields: [{ name: "Customer Number", value: "42", hidden: true }],
    createdAt: NOW.toISOString(),
  });
  expect(onChange).toHaveBeenLastCalledWith(
    expect.objectContaining({ item: sent.item, vaultId: "personal" }),
    "pending",
  );
  expect(screen.getByRole("button", { name: "Saving…" })).toBeTruthy();
  await act(async () => finish("new-login"));
  expect(onChange).toHaveBeenLastCalledWith(
    { id: "new-login", vaultId: "personal", item: sent.item, deleted: false },
    "saved",
  );
  expect(screen.getByText("Item added.")).toBeTruthy();
});

test("errors show as they are typed, and nothing is sent until they are fixed", async () => {
  const { store } = await draw();
  await save();
  expect(screen.getByText("Give the item a name.")).toBeTruthy();
  expect(screen.getByText("Fix the fields marked above.")).toBeTruthy();
  await type("Name", "Bank");
  expect(screen.queryByText("Give the item a name.")).toBeNull();
  await type("Web Address 1", "not an address");
  expect(screen.getByText("Enter a web address, like example.com.")).toBeTruthy();
  await type("Web Address 1", "");
  await type("One-Time Password", "otpauth://hotp/x?secret=GEZDGNBV");
  expect(screen.getByText("This isn't a one-time password setup this app can read.")).toBeTruthy();
  await type("One-Time Password", "");
  await press("Add Field");
  await type("Value 1", "orphan");
  expect(screen.getByText("Give the field a name.")).toBeTruthy();
  await save();
  expect(store.itemCreate).not.toHaveBeenCalled();
  await press("Remove Field 1");
  await save();
  expect(store.itemCreate).toHaveBeenCalledWith(
    expect.objectContaining({ item: expect.objectContaining({ urls: [], oneTimePassword: null, fields: [] }) }),
  );
});

test("editing a card: its values, the month from the list, the year checked; saved with Saved.", async () => {
  const { store, onChange } = await draw({ item: CARD });
  expect(screen.getByRole("heading", { name: "Edit Visa" })).toBeTruthy();
  expect(field("Cardholder Name").value).toBe("Ana Silva");
  expect(field("Card Number").value).toBe("4111111111111234");
  fireEvent.click(screen.getByRole("combobox", { name: "Expiry Month" }));
  fireEvent.click(screen.getByRole("option", { name: "12" }));
  await type("Expiry Year", "30");
  expect(screen.getByText("Enter four digits, like 2030.")).toBeTruthy();
  await type("Expiry Year", "2031");
  fireEvent.click(screen.getByRole("combobox", { name: "Brand" }));
  fireEvent.click(screen.getByRole("option", { name: "Mastercard" }));
  await type("Security Code", "123");
  await type("PIN", "0000");
  await save();
  const sent = store.itemWrite.mock.calls[0]![0];
  expect(sent).toMatchObject({
    itemId: "card-1",
    item: { expiryMonth: "12", expiryYear: "2031", brand: "mastercard", securityCode: "123", pin: "0000" },
  });
  expect(onChange).toHaveBeenNthCalledWith(1, { ...CARD, item: sent.item }, "pending");
  expect(onChange).toHaveBeenLastCalledWith(
    { ...CARD, item: { ...sent.item, updatedAt: "2027-01-05T10:00:00.000Z" } },
    "saved",
  );
  expect(screen.getByText("Saved.")).toBeTruthy();
});

test("a refused save goes back, says why, and keeps what was typed", async () => {
  const { store, onChange } = await draw({ item: LOGIN });
  store.itemWrite.mockRejectedValueOnce(refusal("forbidden"));
  await type("Name", "Renamed");
  await save();
  expect(onChange).toHaveBeenNthCalledWith(1, expect.objectContaining({ id: "login-1" }), "pending");
  expect(onChange).toHaveBeenLastCalledWith(LOGIN, "reverted");
  expect(screen.getByRole("alert").textContent).toContain("You aren't allowed to do that in this vault.");
  expect(field("Name").value).toBe("Renamed");
  expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
});

test("a refused new item goes away", async () => {
  const { store, onChange } = await draw({ kind: "note" });
  store.itemCreate.mockRejectedValueOnce(new Error("offline"));
  await type("Name", "Alarm");
  await save();
  expect(onChange).toHaveBeenLastCalledWith(null, "reverted");
  expect(screen.getByRole("alert").textContent).toContain("Something went wrong. Please try again.");
});

const fileOf = (name: string, size: number) => new File([new Uint8Array(size).fill(1)], name, { type: "image/png" });

test("attachments: added from files, removed, and refused over the limit", async () => {
  const { store } = await draw({ item: NOTE });
  const input = screen.getByLabelText("Add Files") as HTMLInputElement;
  await act(async () => fireEvent.change(input, { target: { files: [fileOf("photo.png", 3)] } }));
  expect(screen.getByText("photo.png")).toBeTruthy();
  await act(async () => fireEvent.change(input, { target: { files: [fileOf("huge.png", ATTACHMENT_MAXIMUM_SIZE)] } }));
  expect(
    screen.getByText("Attachments can hold up to 512 KB in all. Remove one or choose a smaller file."),
  ).toBeTruthy();
  expect(screen.queryByText("huge.png")).toBeNull();
  await act(async () => fireEvent.change(input, { target: { files: [] } }));
  await save();
  const sent = store.itemWrite.mock.calls[0]![0];
  expect(sent.item.attachments).toEqual([
    { id: "attachment-uuid", name: "photo.png", mediaType: "image/png", data: "AQEB", size: 3 },
  ]);
  await press("Remove photo.png");
  expect(screen.queryByText("photo.png")).toBeNull();
});

test("an item too large to save says so", async () => {
  const { store } = await draw({ kind: "note" });
  await type("Name", "Big");
  await type("Note", "x".repeat(1024 * 1024));
  await save();
  expect(screen.getByText("This item is too large to save. Remove an attachment or shorten the note.")).toBeTruthy();
  expect(store.itemCreate).not.toHaveBeenCalled();
});

test("an identity's fields, in Portuguese; Cancel leaves", async () => {
  const { onCancel, store } = await draw({ item: IDENTITY, locale: "pt" });
  expect(field("Número de Contribuinte").value).toBe("123456789");
  await type("Cidade", "Loulé");
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Cancelar" })));
  expect(onCancel).toHaveBeenCalled();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Guardar" })));
  expect(store.itemWrite.mock.calls[0]![0].item.city).toBe("Loulé");
});

test("a new card and a new identity start empty; the generator's dialog closes", async () => {
  await draw({ kind: "card" });
  expect(field("Card Number").value).toBe("");
  expect(screen.queryByRole("button", { name: "Generate" })).toBeNull();
  cleanup();
  await draw({ kind: "identity" });
  expect(field("First Name").value).toBe("");
  cleanup();
  await draw({ item: LOGIN as StoredItem });
  await press("Generate");
  await press("Close");
  expect(field("Password").value).toBe("hunter2");
});

test("a password typed by hand; a new item dated now unless told", async () => {
  const { store } = await draw({ now: undefined });
  await type("Name", "Mail");
  await type("Password", "typed-secret");
  await save();
  const sent = store.itemCreate.mock.calls[0]![0].item;
  expect(sent.password).toBe("typed-secret");
  expect(Date.parse(sent.createdAt)).toBeGreaterThan(Date.parse("2027-01-01") - 10 * 365 * 86_400_000);
});

test("one address or field changed among several; empty fields dropped; an unknown brand kept; a file with no type", async () => {
  const { store } = await draw({ item: { ...CARD, item: { ...(CARD.item as CardItem), brand: "elo" } } });
  fireEvent.click(screen.getByRole("combobox", { name: "Brand" }));
  expect(screen.getByRole("option", { name: "elo" })).toBeTruthy();
  fireEvent.click(screen.getByRole("option", { name: "elo" }));
  await press("Add Field");
  await press("Add Field");
  await press("Add Field");
  await type("Field Name 2", "Branch");
  await type("Value 2", "Faro");
  await type("Field Name 1", "Customer");
  await type("Value 1", "42");
  const input = screen.getByLabelText("Add Files") as HTMLInputElement;
  const untyped = new File([new Uint8Array([1])], "blob.bin", { type: "" });
  await act(async () => fireEvent.change(input, { target: { files: [untyped] } }));
  await save();
  const sent = store.itemWrite.mock.calls[0]![0].item;
  expect(sent.brand).toBe("elo");
  expect(sent.fields.map((entry: { name: string }) => entry.name)).toEqual(["Customer", "Branch"]);
  expect(sent.attachments[0].mediaType).toBe("application/octet-stream");
  cleanup();
  const login = await draw();
  await type("Name", "Mail");
  await press("Add Web Address");
  await type("Web Address 2", "mail.example");
  await type("Web Address 1", "example.com");
  await save();
  expect(login.store.itemCreate.mock.calls[0]![0].item.urls).toEqual(["example.com", "mail.example"]);
});

test("a new login shows its web address field at once; more are added and saved in order", async () => {
  const { store } = await draw();
  await type("Name", "Bank");
  await type("Web Address 1", "https://bank.example/login");
  await press("Add Web Address");
  await type("Web Address 2", "bank.example");
  await save();
  expect(store.itemCreate.mock.calls[0]![0].item.urls).toEqual(["https://bank.example/login", "bank.example"]);
});

test("a web address is http, https or a bare host; one the item already had stays as it is", async () => {
  const invalid = "Enter a web address, like example.com.";
  await draw();
  for (const value of ["javascript:alert(1)", "ftp://files.example", "https://", "bank example"]) {
    await type("Web Address 1", value);
    expect(screen.getByText(invalid)).toBeTruthy();
  }
  for (const value of ["http://bank.example", "https://bank.example/login?next=1", "bank.example", "localhost:3000"]) {
    await type("Web Address 1", value);
    expect(screen.queryByText(invalid)).toBeNull();
  }
  cleanup();
  const { store } = await draw({ item: LOGIN });
  expect(field("Web Address 2").value).toBe("android://bank.app");
  expect(screen.queryByText(invalid)).toBeNull();
  await save();
  expect(store.itemWrite.mock.calls[0]![0].item.urls).toEqual(["https://bank.example", "android://bank.app"]);
});

test("editing a login without addresses shows one empty web address field, left out when saved empty", async () => {
  const { store } = await draw({ item: { ...LOGIN, item: { ...LOGIN.item, urls: [] } as typeof LOGIN.item } });
  expect(field("Web Address 1").value).toBe("");
  await save();
  expect(store.itemWrite.mock.calls[0]![0].item.urls).toEqual([]);
});

test("the password has Check for Leaks beside the generator once typed, checking what is typed", async () => {
  const breachCheck = vi.fn(async () => ({ breached: false, count: 0 }));
  await draw({ breachCheck });
  expect(screen.queryByRole("button", { name: "Check for Leaks" })).toBeNull();
  await act(async () => fireEvent.change(screen.getByLabelText("Password"), { target: { value: "typed-secret" } }));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Check for Leaks" })));
  expect(breachCheck).toHaveBeenCalledWith("typed-secret");
  expect(screen.getAllByRole("status").some((status) => status.textContent === "Not found in known leaks.")).toBe(true);
});
