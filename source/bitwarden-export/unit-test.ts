import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { exportBitwarden } from "@sharadox/credential-web-library/bitwarden-export";
import { importBitwarden } from "@sharadox/credential-web-library/bitwarden-import";
import { createCredentialItem } from "@sharadox/credential-web-library/credential-item";

const fixture = readFileSync(`${import.meta.dirname}/../bitwarden-import/test-fixture/export.json`, "utf8");
const OPTIONS = { vaultName: "Bitwarden" };

const counter = () => {
  let next = 0;
  return () => `00000000-0000-7000-8000-${String((next += 1)).padStart(12, "0")}`;
};

test("round-trips everything Bitwarden's format holds through importBitwarden", () => {
  const imported = importBitwarden(fixture, OPTIONS).vaults;
  const again = importBitwarden(exportBitwarden(imported, { identifier: counter() }), OPTIONS).vaults;
  expect(again).toEqual(imported);
});

test("writes Bitwarden's unencrypted JSON: a folder a vault, every kind in its shape", () => {
  const login = createCredentialItem({
    kind: "login",
    name: "Bank",
    email: "ana@bank.example",
    password: "pw",
    urls: ["https://bank.example"],
    passkeys: [
      {
        relyingPartyIdentifier: "bank.example",
        relyingPartyName: "",
        userName: "",
        userHandle: "",
        credentialIdentifier: "c2hvcnQ",
        privateKey: "a2V5",
        signCount: 0,
        discoverable: false,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ],
  });
  const note = createCredentialItem({
    kind: "note",
    name: "Note",
    note: "text",
    fields: [{ name: "a", value: "b", hidden: true }],
  });
  const card = createCredentialItem({ kind: "card", name: "Card", brand: "visa", expiryMonth: "04" });
  const identity = createCredentialItem({ kind: "identity", name: "Me", taxNumber: "123" });
  const data = JSON.parse(
    exportBitwarden([{ name: "Personal", items: [login, note, card, identity] }], { identifier: counter() }),
  );
  expect(data.encrypted).toBe(false);
  expect(data.folders).toEqual([{ id: "00000000-0000-7000-8000-000000000001", name: "Personal" }]);
  expect(data.items.map((item: { type: number }) => item.type)).toEqual([1, 2, 3, 4]);
  expect(data.items[0]).toMatchObject({
    folderId: "00000000-0000-7000-8000-000000000001",
    notes: null,
    login: {
      username: "ana@bank.example",
      password: "pw",
      totp: null,
      uris: [{ match: null, uri: "https://bank.example" }],
      fido2Credentials: [{ credentialId: "b64.c2hvcnQ", keyValue: "a2V5", counter: "0", discoverable: "false" }],
    },
  });
  expect(data.items[1]).toMatchObject({
    notes: "text",
    secureNote: { type: 0 },
    fields: [{ name: "a", value: "b", type: 1, linkedId: null }],
  });
  expect(data.items[2].card).toMatchObject({ brand: "Visa", expMonth: "04", expYear: null });
  expect(data.items[3].identity).toMatchObject({ ssn: "123", address3: null, title: null });
  const oddPasskey = { ...login.passkeys[0]!, credentialIdentifier: "not base64url!" };
  const odd = JSON.parse(exportBitwarden([{ name: "x", items: [{ ...login, passkeys: [oddPasskey] }] }]));
  expect(odd.items[0].login.fido2Credentials[0].credentialId).toBe("b64.not base64url!");
  const unknownBrand = createCredentialItem({ kind: "card", brand: "some-brand" });
  expect(JSON.parse(exportBitwarden([{ name: "x", items: [unknownBrand] }])).items[0].card.brand).toBe("some-brand");
});
