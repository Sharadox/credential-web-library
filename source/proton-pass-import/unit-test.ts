import { readFileSync } from "node:fs";
import { strToU8, zipSync } from "fflate";
import { expect, test } from "vitest";
import { ImportError } from "@sharadox/credential-web-library/import-error";
import { importProtonPass } from "@sharadox/credential-web-library/proton-pass-import";

const json = readFileSync(`${import.meta.dirname}/test-fixture/data.json`, "utf8");
const csv = readFileSync(`${import.meta.dirname}/test-fixture/export.csv`, "utf8");
const OPTIONS = { vaultName: "Imported" };

const reason = (input: string | Uint8Array) => {
  try {
    importProtonPass(input, OPTIONS);
  } catch (error) {
    expect(error).toBeInstanceOf(ImportError);
    return (error as ImportError).reason;
  }
};

test("imports the JSON export: vaults, logins, notes, cards, identities and other types as notes", () => {
  const { vaults, skipped } = importProtonPass(json, OPTIONS);
  expect(vaults.map((vault) => [vault.name, vault.items.map((item) => `${item.kind}:${item.name}`)])).toEqual([
    ["Personal", ["login:Bank", "login:Old forum", "login:Passkey site", "note:Wi-Fi at home", "note:Newsletters"]],
    ["Work", ["card:Company card", "identity:Ana at work", "note:Office Wi-Fi", "note:Server key"]],
    ["Imported", []],
  ]);
  expect(skipped).toEqual([
    { position: 3, name: "Passkey site", reason: "passkey-unsupported" },
    { position: 5, name: "Deleted shop", reason: "trashed" },
    { position: 11, name: "", reason: "malformed-item" },
    { position: 12, name: "", reason: "malformed-item" },
    { position: 13, name: "No content", reason: "malformed-item" },
  ]);
  const [personal, work] = vaults;
  expect(personal!.items[0]).toEqual({
    version: 1,
    kind: "login",
    name: "Bank",
    note: "Main account",
    favorite: true,
    fields: [
      { name: "Customer number", value: "123-456", hidden: false },
      { name: "Security answer", value: "blue whale", hidden: true },
      { name: "Second factor", value: "otpauth://totp/Backup?secret=GEZDGNBVGY3TQOJQ", hidden: true },
      { name: "Opened", value: "2024-01-02", hidden: false },
    ],
    attachments: [],
    createdAt: "2024-02-12T10:55:20.000Z",
    updatedAt: "2024-02-12T10:55:49.000Z",
    username: "ana.silva",
    email: "ana@mail.example",
    password: "correct horse battery",
    urls: ["https://bank.example/", "https://app.bank.example/"],
    oneTimePassword: "otpauth://totp/Bank:ana?secret=JBSWY3DPEHPK3PXP&issuer=Bank&algorithm=SHA1&digits=6&period=30",
    passwordHistory: [],
    passkeys: [],
  });
  expect(personal!.items[1]).toMatchObject({
    email: "ana@forum.example",
    username: "",
    oneTimePassword: null,
    fields: [{ name: "totpUri", value: "not-base32!", hidden: true }],
  });
  expect(personal!.items[2]).toMatchObject({
    username: "ana",
    passkeys: [],
    oneTimePassword: "otpauth://totp/Passkey?secret=GEZDGNBVGY3TQOJQ&algorithm=SHA1&digits=6&period=30",
    fields: [{ name: "Recovery", value: "ABCDEFGH", hidden: true }],
  });
  expect(personal!.items[3]).toMatchObject({ note: "The router is in the hall.", fields: [] });
  expect(personal!.items[4]).toMatchObject({
    note: "For shops",
    fields: [{ name: "aliasEmail", value: "newsletters.quiet123@passmail.example", hidden: false }],
  });
  expect(work!.items[0]).toMatchObject({
    holder: "Ana Silva",
    brand: "visa",
    number: "4242424242424242",
    securityCode: "123",
    expiryMonth: "03",
    expiryYear: "2029",
    pin: "9876",
    note: "Expenses only",
  });
  expect(work!.items[1]).toMatchObject({
    firstName: "Ana",
    middleName: "Maria",
    lastName: "Silva",
    email: "ana@company.example",
    telephone: "+351 912 345 678",
    company: "Example Lda",
    addressLine1: "Rua do Sol 1",
    city: "Almancil",
    region: "Faro",
    postalCode: "8135-000",
    country: "Portugal",
    taxNumber: "123456789",
    passportNumber: "P1234567",
    licenseNumber: "L-998877",
    fields: [
      { name: "birthdate", value: "1990-05-01", hidden: false },
      { name: "Nickname", value: "Aninhas", hidden: false },
      { name: "floor", value: "2", hidden: false },
      { name: "jobTitle", value: "Designer", hidden: false },
      { name: "Blood type", value: "O+", hidden: true },
    ],
  });
  expect(work!.items[2]).toMatchObject({
    fields: [
      { name: "ssid", value: "Office", hidden: false },
      { name: "password", value: "wifi-password", hidden: true },
      { name: "security", value: "2", hidden: false },
      { name: "Admin", value: "router-admin", hidden: true },
    ],
  });
  expect(work!.items[3]).toMatchObject({
    fields: [
      { name: "privateKey", value: expect.stringContaining("OPENSSH"), hidden: true },
      { name: "publicKey", value: "ssh-ed25519 AAAA ana@laptop", hidden: false },
    ],
  });
});

test("reads the JSON inside the export's zip, and the zip's bytes as text when they aren't one", () => {
  const zip = zipSync({ "Proton Pass/data.json": strToU8(json) });
  expect(importProtonPass(zip, OPTIONS).vaults).toHaveLength(3);
  expect(importProtonPass(strToU8(csv), OPTIONS).vaults.map((vault) => vault.name)).toEqual([
    "Personal",
    "Work",
    "Imported",
  ]);
});

test("refuses encrypted exports and files that aren't Proton Pass's", () => {
  expect(reason(zipSync({ "Proton Pass/data.pgp": strToU8("x") }))).toBe("encrypted-export");
  expect(reason("-----BEGIN PGP MESSAGE-----\nxyz\n-----END PGP MESSAGE-----")).toBe("encrypted-export");
  expect(reason(JSON.stringify({ encrypted: true, vaults: {} }))).toBe("encrypted-export");
  expect(reason(zipSync({ "other.txt": strToU8("x") }))).toBe("malformed");
  expect(reason(new Uint8Array([0x50, 0x4b, 3, 4, 9]))).toBe("malformed");
  expect(reason("{ not json")).toBe("malformed");
  expect(reason(JSON.stringify({ encrypted: false }))).toBe("malformed");
  expect(reason(JSON.stringify({ encrypted: false, vaults: { one: { name: "x", items: "no" } } }))).toBe("malformed");
  expect(reason("title,secret\nx,y\n")).toBe("malformed");
  expect(reason('name,url\n"open')).toBe("malformed");
});

test("imports the CSV export, its cards and identities from the JSON in their note", () => {
  const { vaults, skipped } = importProtonPass(csv, OPTIONS);
  expect(vaults.map((vault) => [vault.name, vault.items.map((item) => `${item.kind}:${item.name}`)])).toEqual([
    ["Personal", ["note:Wi-Fi at home", "login:Bank", "note:Newsletters"]],
    ["Work", ["card:Company card", "identity:Ana at work", "card:Odd card", "card:Bare card", "identity:Solo"]],
    ["Imported", ["note:Office Wi-Fi"]],
  ]);
  expect(skipped).toEqual([
    { position: 6, name: "Broken card", reason: "malformed-item" },
    { position: 11, name: "", reason: "empty" },
  ]);
  const [personal, work, imported] = vaults;
  expect(personal!.items[1]).toMatchObject({
    email: "ana@mail.example",
    username: "ana.silva",
    password: "correct horse battery",
    urls: ["https://bank.example/", "https://app.bank.example/"],
    note: "Main account",
    oneTimePassword: "otpauth://totp/Bank:ana?secret=JBSWY3DPEHPK3PXP&issuer=Bank&algorithm=SHA1&digits=6&period=30",
    createdAt: "2024-02-12T10:55:20.000Z",
  });
  expect(personal!.items[2]).toMatchObject({
    fields: [{ name: "aliasEmail", value: "newsletters.quiet123@passmail.example", hidden: false }],
  });
  expect(work!.items[0]).toMatchObject({
    brand: "mastercard",
    expiryMonth: "11",
    expiryYear: "2030",
    note: "Expenses only",
    securityCode: "321",
  });
  expect(work!.items[1]).toMatchObject({ firstName: "Ana", lastName: "Silva", city: "Almancil", note: "" });
  expect(work!.items[2]).toMatchObject({
    expiryMonth: "",
    expiryYear: "",
    fields: [{ name: "expirationDate", value: "03/29", hidden: false }],
  });
  expect(work!.items[3]).toMatchObject({ expiryMonth: "", fields: [] });
  expect(work!.items[4]).toMatchObject({ firstName: "Madonna", middleName: "", lastName: "" });
  expect(imported!.items[0]).toMatchObject({ note: "Router in the hall" });
});

test("reads older CSV exports: no type, no vault, no email column (the username is the email)", () => {
  const { vaults } = importProtonPass(
    "name,url,username,password,note,totp,createTime,modifyTime\nForum,https://forum.example/,ana@forum.example,pw,,bad secret!,,\n",
    OPTIONS,
  );
  expect(vaults[0]).toMatchObject({ name: "Imported" });
  expect(vaults[0]!.items[0]).toMatchObject({
    kind: "login",
    email: "ana@forum.example",
    username: "",
    urls: ["https://forum.example/"],
    oneTimePassword: null,
    fields: [{ name: "totp", value: "bad secret!", hidden: true }],
  });
});
