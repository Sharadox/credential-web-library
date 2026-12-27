import { expect, test } from "vitest";
import { createCredentialItem } from "@sharadox/credential-web-library/credential-item";
import { ITEM_KIND_ICON, itemSummary } from "@sharadox/credential-web-library/item-kind";

test("each kind has its icon", () => {
  expect(ITEM_KIND_ICON).toEqual({ login: "key", note: "document-check", card: "euro", identity: "user" });
});

test("sums an item up in a line, never with a secret", () => {
  const summary = (input: { kind: "login" | "note" | "card" | "identity" } & Record<string, unknown>) =>
    itemSummary(createCredentialItem({ name: "Item", ...input } as Parameters<typeof createCredentialItem>[0]), "en");
  expect(summary({ kind: "login", username: "ana", email: "ana@example.com", password: "secret" })).toBe("ana");
  expect(summary({ kind: "login", email: "ana@example.com" })).toBe("ana@example.com");
  expect(summary({ kind: "login", urls: ["https://bank.example/login"] })).toBe("bank.example");
  expect(summary({ kind: "login", urls: ["not an address"] })).toBe("not an address");
  expect(summary({ kind: "login" })).toBe("");
  expect(summary({ kind: "note", note: "First line\nSecond" })).toBe("First line");
  expect(summary({ kind: "card", number: "4111 1111 1111 1234", brand: "visa" })).toBe("Visa, Ending in 1234");
  expect(summary({ kind: "card", number: "4111111111111234", brand: "newbrand" })).toBe("Ending in 1234");
  expect(itemSummary(createCredentialItem({ kind: "card", name: "C", brand: "visa" }), "pt")).toBe("Visa");
  expect(summary({ kind: "identity", firstName: "Ana", lastName: "Silva", email: "ana@example.com" })).toBe(
    "Ana Silva",
  );
  expect(summary({ kind: "identity", email: "ana@example.com" })).toBe("ana@example.com");
});
