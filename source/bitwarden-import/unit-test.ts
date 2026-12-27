import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { importBitwarden } from "@sharadox/credential-web-library/bitwarden-import";
import { ImportError } from "@sharadox/credential-web-library/import-error";

const fixture = readFileSync(`${import.meta.dirname}/test-fixture/export.json`, "utf8");
const OPTIONS = { vaultName: "Bitwarden" };
const guidBytes = (guid: string) => Buffer.from(guid.replaceAll("-", ""), "hex").toString("base64url");

test("imports Bitwarden's JSON: folders as vaults, every type, passkeys and history", () => {
  const { vaults, skipped } = importBitwarden(fixture, OPTIONS);
  expect(vaults.map((vault) => [vault.name, vault.items.map((item) => `${item.kind}:${item.name}`)])).toEqual([
    ["Finance", ["login:Bank", "card:Company card"]],
    ["Empty folder", []],
    ["Bitwarden", ["login:Mail", "note:Recovery codes", "identity:Ana", "note:Server key", "note:Passport"]],
  ]);
  expect(skipped).toEqual([
    { position: 7, name: "Old shop", reason: "trashed" },
    { position: 9, name: "", reason: "malformed-item" },
  ]);
  const [finance, , unsorted] = vaults;
  expect(finance!.items[0]).toEqual({
    version: 1,
    kind: "login",
    name: "Bank",
    note: "Main account",
    favorite: true,
    fields: [
      { name: "Customer number", value: "123-456", hidden: false },
      { name: "Security answer", value: "blue whale", hidden: true },
      { name: "Business", value: "true", hidden: false },
    ],
    attachments: [],
    createdAt: "2025-01-05T08:00:00.000Z",
    updatedAt: "2026-03-02T10:11:12.000Z",
    username: "ana.silva",
    email: "",
    password: "correct horse battery",
    urls: ["https://bank.example/login", "https://app.bank.example/"],
    oneTimePassword: "otpauth://totp/Bank:ana?secret=JBSWY3DPEHPK3PXP&issuer=Bank&algorithm=SHA1&digits=6&period=30",
    passwordHistory: [{ password: "older-password", changedAt: "2025-06-01T09:00:00.000Z" }],
    passkeys: [
      {
        relyingPartyIdentifier: "bank.example",
        relyingPartyName: "Bank Example",
        userName: "ana.silva",
        userHandle: "dXNlci1oYW5kbGU",
        credentialIdentifier: guidBytes("6f1e8a52-3c4d-4b5e-9f60-718293a4b5c6"),
        privateKey: "MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQg",
        signCount: 7,
        discoverable: true,
        createdAt: "2025-02-01T12:00:00.000Z",
      },
    ],
  });
  expect(finance!.items[1]).toMatchObject({
    holder: "Ana Silva",
    brand: "american-express",
    number: "378282246310005",
    expiryMonth: "04",
    expiryYear: "2030",
    securityCode: "1234",
    note: "",
  });
  expect(unsorted!.items[0]).toMatchObject({
    username: "ana@mail.example",
    urls: [],
    oneTimePassword: "otpauth://totp/?secret=JBSWY3DPEHPK3PXP&algorithm=SHA1&digits=6&period=30",
    passkeys: [
      {
        credentialIdentifier: "Y3JlZGVudGlhbC1pZA",
        privateKey: "a2V5",
        relyingPartyName: "",
        userName: "",
        userHandle: "",
        signCount: 0,
        discoverable: false,
      },
    ],
  });
  expect(unsorted!.items[1]).toMatchObject({ kind: "note", note: "1111 2222 3333" });
  expect(unsorted!.items[2]).toMatchObject({
    title: "Ms",
    firstName: "Ana",
    middleName: "Maria",
    lastName: "Silva",
    addressLine1: "Rua do Sol 1",
    addressLine2: "Floor 2, Door B",
    city: "Almancil",
    region: "Faro",
    postalCode: "8135-000",
    country: "PT",
    company: "Example Lda",
    email: "ana@company.example",
    telephone: "+351 912 345 678",
    taxNumber: "123456789",
    passportNumber: "P1234567",
    licenseNumber: "L-998877",
    fields: [{ name: "username", value: "ana.s", hidden: false }],
  });
  expect(unsorted!.items[3]).toMatchObject({
    fields: [
      { name: "privateKey", value: expect.stringContaining("OPENSSH"), hidden: true },
      { name: "publicKey", value: "ssh-ed25519 AAAA ana@laptop", hidden: false },
      { name: "keyFingerprint", value: "SHA256:abcdef", hidden: false },
    ],
  });
  expect(unsorted!.items[4]).toMatchObject({
    fields: [
      { name: "number", value: "P7654321", hidden: false },
      { name: "issuingCountry", value: "PT", hidden: false },
      { name: "expiry", value: "2031", hidden: false },
    ],
  });
});

test("reads organization exports: collections as vaults", () => {
  const { vaults } = importBitwarden(
    JSON.stringify({
      encrypted: false,
      collections: [{ id: "c1", name: "Team" }],
      items: [
        { type: 2, name: "Shared", notes: "x", folderId: null, collectionIds: ["c1"], favorite: false },
        { type: 3, name: "Card", card: { brand: "Some Brand", expMonth: null }, collectionIds: ["gone"] },
        { type: 3, name: "Plain card", card: { brand: null } },
        "not an item",
        { type: 4, name: "Bare identity" },
        {
          type: 1,
          name: "Bad code",
          login: {
            totp: "otpauth://hotp/x?secret=JBSWY3DPEHPK3PXP",
            fido2Credentials: [{ credentialId: "plain-identifier", keyValue: "a2V5", rpId: "x.example" }],
          },
          passwordHistory: [{ password: "undated" }],
        },
      ],
    }),
    OPTIONS,
  );
  expect(vaults.map((vault) => [vault.name, vault.items.map((item) => item.name)])).toEqual([
    ["Team", ["Shared"]],
    ["Bitwarden", ["Card", "Plain card", "Bare identity", "Bad code"]],
  ]);
  expect(vaults[1]!.items[0]).toMatchObject({ brand: "some-brand", expiryMonth: "" });
  expect(vaults[1]!.items[1]).toMatchObject({ brand: "" });
  expect(vaults[1]!.items[2]).toMatchObject({ kind: "identity", fields: [] });
  expect(vaults[1]!.items[3]).toMatchObject({
    oneTimePassword: null,
    fields: [{ name: "totp", value: "otpauth://hotp/x?secret=JBSWY3DPEHPK3PXP", hidden: true }],
    passkeys: [{ credentialIdentifier: "plain-identifier", discoverable: false, createdAt: expect.any(String) }],
    passwordHistory: [{ password: "undated", changedAt: expect.any(String) }],
  });
});

test("refuses encrypted and malformed exports", () => {
  const reason = (text: string) => {
    try {
      importBitwarden(text, OPTIONS);
    } catch (error) {
      expect(error).toBeInstanceOf(ImportError);
      return (error as ImportError).reason;
    }
  };
  expect(reason(JSON.stringify({ encrypted: true, passwordProtected: true, data: "x" }))).toBe("encrypted-export");
  expect(reason("not json")).toBe("malformed");
  expect(reason(JSON.stringify({ encrypted: false }))).toBe("malformed");
  expect(reason("[]")).toBe("malformed");
});
