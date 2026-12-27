import { expect, test } from "vitest";
import {
  createImportCollector,
  importDate,
  importOneTimePassword,
  importText,
  importValueFields,
} from "@sharadox/credential-web-library/credential-import";
import { ATTACHMENT_MAXIMUM_SIZE } from "@sharadox/credential-web-library/credential-item";
import { ImportError } from "@sharadox/credential-web-library/import-error";

test("gathers items into vaults by name, in order, and records what it skips", () => {
  const collector = createImportCollector();
  collector.vault("Empty");
  collector.add("Personal", 1, { kind: "note", name: "One" });
  collector.add("Work", 2, { kind: "login", name: "Two" });
  collector.add("Personal", 3, { kind: "note", name: "Three" });
  collector.skip(4, "Four", "trashed");
  const tooLarge = {
    id: "a",
    name: "a",
    mediaType: "text/plain",
    data: "A".repeat(Math.ceil(((ATTACHMENT_MAXIMUM_SIZE + 3) * 4) / 3)),
    size: ATTACHMENT_MAXIMUM_SIZE + 3,
  };
  collector.add("Personal", 5, { kind: "note", name: "Five", attachments: [tooLarge] });
  collector.add("Personal", 6, { kind: "note", attachments: [tooLarge] });
  const result = collector.result();
  expect(result.vaults.map((vault) => [vault.name, vault.items.map((item) => item.name)])).toEqual([
    ["Empty", []],
    ["Personal", ["One", "Three"]],
    ["Work", ["Two"]],
  ]);
  expect(result.skipped).toEqual([
    { position: 4, name: "Four", reason: "trashed" },
    { position: 5, name: "Five", reason: "attachment-too-large" },
    { position: 6, name: "", reason: "attachment-too-large" },
  ]);
});

test("reads texts, dates and one-time passwords leniently", () => {
  expect(importText("a")).toBe("a");
  expect(importText(3)).toBe("3");
  expect(importText(null)).toBe("");
  expect(importText({})).toBe("");
  expect(importDate(1707735320)).toBe("2024-02-12T10:55:20.000Z");
  expect(importDate("1707735320")).toBe("2024-02-12T10:55:20.000Z");
  expect(importDate("2024-02-12T10:55:20.123Z")).toBe("2024-02-12T10:55:20.123Z");
  expect(importDate("")).toBeUndefined();
  expect(importDate("someday")).toBeUndefined();
  expect(importDate(null)).toBeUndefined();
  expect(importOneTimePassword("")).toBeNull();
  expect(importOneTimePassword("JBSWY3DPEHPK3PXP")).toBe(
    "otpauth://totp/?secret=JBSWY3DPEHPK3PXP&algorithm=SHA1&digits=6&period=30",
  );
  expect(importOneTimePassword("otpauth://totp/Bank:ana?secret=JBSWY3DPEHPK3PXP")).toBe(
    "otpauth://totp/Bank:ana?secret=JBSWY3DPEHPK3PXP&issuer=Bank&algorithm=SHA1&digits=6&period=30",
  );
  expect(importOneTimePassword("otpauth://hotp/Bank?secret=JBSWY3DPEHPK3PXP")).toBeUndefined();
});

test("an import error carries its reason", () => {
  const error = new ImportError("encrypted-export");
  expect(error).toMatchObject({
    name: "ImportError",
    reason: "encrypted-export",
    message: "import refused: encrypted-export",
  });
});

test("turns an unknown type's values into fields, hiding secrets, leaving out the used and the empty", () => {
  expect(
    importValueFields(
      { ssid: "Office", password: "x", security: 2, empty: "", nested: { a: 1 }, privateKey: "k", pin: "1", name: "n" },
      ["name"],
    ),
  ).toEqual([
    { name: "ssid", value: "Office", hidden: false },
    { name: "password", value: "x", hidden: true },
    { name: "security", value: "2", hidden: false },
    { name: "privateKey", value: "k", hidden: true },
    { name: "pin", value: "1", hidden: true },
  ]);
});
