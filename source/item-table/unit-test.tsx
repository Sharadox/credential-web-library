// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ItemTable } from "@sharadox/credential-web-library/item-table";
import { CARD, IDENTITY, LOGIN, NOTE, VAULTS } from "@sharadox/credential-web-library/test-fixture/credential-data";

afterEach(cleanup);

const ITEMS = [
  LOGIN,
  NOTE,
  CARD,
  IDENTITY,
  { ...NOTE, id: "gone", deleted: true, item: { ...NOTE.item, name: "Old" } },
];

const table = () => screen.getByRole("table", { name: "Items" });
const names = () =>
  within(table())
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[1]?.textContent);

test("a table of the items not in the trash: kind, name, a line about each, favorite and vault", () => {
  render(<ItemTable locale="en" items={ITEMS} vaults={VAULTS} />);
  expect(names()).toEqual(["Bank of Lisbon", "Alarm Code", "Visa", "Me"]);
  const login = within(table()).getAllByRole("row")[1]!;
  expect(within(login).getByRole("img", { name: "Login" })).toBeTruthy();
  expect(login.textContent).toContain("ana");
  expect(login.textContent).toContain("Favorite");
  expect(login.textContent).toContain("Personal");
  expect(login.textContent).not.toContain("hunter2");
  expect(within(table()).getAllByRole("row")[3]!.textContent).toContain("Visa, Ending in 1234");
});

test("the search filters as it is typed, every word anywhere", () => {
  render(<ItemTable locale="en" items={ITEMS} />);
  const search = screen.getByRole("searchbox", { name: "Search" });
  fireEvent.change(search, { target: { value: "alarm code" } });
  expect(names()).toEqual(["Alarm Code"]);
  fireEvent.change(search, { target: { value: "ANA faro" } });
  expect(names()).toEqual(["Bank of Lisbon"]);
  fireEvent.change(search, { target: { value: "nothing like it" } });
  expect(screen.getByText("Nothing Found")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Add Item" })).toBeNull();
});

test("opens a row, by a link or a callback", async () => {
  const onItemSelect = vi.fn();
  render(<ItemTable locale="en" items={ITEMS} onItemSelect={onItemSelect} />);
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Alarm Code" })[0]!));
  expect(onItemSelect).toHaveBeenCalledWith(NOTE);
  cleanup();
  render(<ItemTable locale="en" items={ITEMS} itemHref={(item) => `/item/${item.id}`} />);
  expect(screen.getAllByRole("link", { name: "Visa" })[0]!.getAttribute("href")).toBe("/item/card-1");
});

test("an item of a vault not in the list has an empty vault cell", () => {
  render(<ItemTable locale="en" items={[{ ...NOTE, vaultId: "elsewhere" }]} vaults={VAULTS} />);
  expect(within(table()).getAllByRole("row")[1]!.textContent).not.toContain("Work");
});

test("the trash shows only what is in it", () => {
  render(<ItemTable locale="en" items={ITEMS} trash />);
  expect(names()).toEqual(["Old"]);
});

test("empty: Add Item and Import; skeleton rows while on their way; Portuguese", async () => {
  const onItemAdd = vi.fn();
  const onImport = vi.fn();
  render(<ItemTable locale="en" items={[]} onItemAdd={onItemAdd} onImport={onImport} />);
  expect(screen.getByText("No Items Yet")).toBeTruthy();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Add Item" })));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Import" })));
  expect(onItemAdd).toHaveBeenCalled();
  expect(onImport).toHaveBeenCalled();
  cleanup();
  render(<ItemTable locale="pt" items={undefined} />);
  expect(screen.getByRole("table", { name: "Itens" }).getAttribute("aria-busy")).toBe("true");
  cleanup();
  render(<ItemTable locale="en" items={[]} />);
  expect(screen.queryByRole("button")).toBeNull();
});

test("sorts by name, both ways", async () => {
  render(<ItemTable locale="en" items={ITEMS} />);
  await act(async () => fireEvent.click(within(table()).getByRole("button", { name: /Name/ })));
  expect(names()).toEqual(["Alarm Code", "Bank of Lisbon", "Me", "Visa"]);
  await act(async () => fireEvent.click(within(table()).getByRole("button", { name: /Name/ })));
  expect(names()).toEqual(["Visa", "Me", "Bank of Lisbon", "Alarm Code"]);
});
