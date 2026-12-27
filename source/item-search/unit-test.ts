import { expect, test } from "vitest";
import { createCredentialItem } from "@sharadox/credential-web-library/credential-item";
import { searchItems } from "@sharadox/credential-web-library/item-search";

const bank = createCredentialItem({
  kind: "login",
  name: "Bank",
  username: "Ana.Silva",
  email: "ana@mail.example",
  urls: ["https://bank.example/login"],
});
const note = createCredentialItem({ kind: "note", name: "Wi-Fi", note: "Router PASSWORD is on the box" });
const card = createCredentialItem({ kind: "card", name: "Company card", number: "4242" });

test("matches name, username, email, addresses and note, ignoring case", () => {
  const items = [bank, note, card];
  expect(searchItems(items, "BANK.example")).toEqual([bank]);
  expect(searchItems(items, "ana.silva")).toEqual([bank]);
  expect(searchItems(items, "MAIL.EXAMPLE")).toEqual([bank]);
  expect(searchItems(items, "password")).toEqual([note]);
  expect(searchItems(items, "card")).toEqual([card]);
  expect(searchItems(items, "4242")).toEqual([]);
});

test("needs every word somewhere, and an empty query keeps everything", () => {
  expect(searchItems([bank, note], "bank ana")).toEqual([bank]);
  expect(searchItems([bank, note], "bank router")).toEqual([]);
  expect(searchItems([bank, note], "   ")).toEqual([bank, note]);
});

test("searches wrapped entries through a selector", () => {
  const entries = [
    { id: "1", item: bank },
    { id: "2", item: note },
  ];
  expect(searchItems(entries, "wi-fi", (entry) => entry.item)).toEqual([entries[1]]);
});
