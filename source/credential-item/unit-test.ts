import { expect, test } from "vitest";
import {
  ATTACHMENT_MAXIMUM_SIZE,
  CREDENTIAL_ITEM_MAXIMUM_SIZE,
  createCredentialItem,
  credentialItemSize,
  parseCredentialItem,
} from "@sharadox/credential-web-library/credential-item";
import { CredentialItemError } from "@sharadox/credential-web-library/credential-item-error";

const NOW = new Date("2027-01-04T10:00:00.000Z");

const base64Url = (size: number) => "A".repeat(Math.ceil((size * 4) / 3));

test("creates every kind with its defaults", () => {
  expect(createCredentialItem({ kind: "login", name: "Bank" }, { now: NOW })).toEqual({
    version: 1,
    kind: "login",
    name: "Bank",
    note: "",
    favorite: false,
    fields: [],
    attachments: [],
    createdAt: "2027-01-04T10:00:00.000Z",
    updatedAt: "2027-01-04T10:00:00.000Z",
    username: "",
    email: "",
    password: "",
    urls: [],
    oneTimePassword: null,
    passwordHistory: [],
    passkeys: [],
  });
  expect(createCredentialItem({ kind: "note", note: "Text" }, { now: NOW })).toMatchObject({
    kind: "note",
    name: "",
    note: "Text",
  });
  expect(createCredentialItem({ kind: "card", number: "4242" }, { now: NOW })).toMatchObject({
    kind: "card",
    holder: "",
    number: "4242",
    expiryMonth: "",
    expiryYear: "",
    securityCode: "",
    pin: "",
    brand: "",
  });
  const identity = createCredentialItem({ kind: "identity", firstName: "Ana" }, { now: NOW });
  expect(identity).toMatchObject({ kind: "identity", firstName: "Ana", taxNumber: "", country: "" });
  expect(Object.keys(identity)).toHaveLength(8 + 1 + 16);
});

test("uses the current time when none is given", () => {
  const before = Date.now();
  const item = createCredentialItem({ kind: "note" });
  expect(Date.parse(item.createdAt)).toBeGreaterThanOrEqual(before);
  expect(item.updatedAt).toBe(item.createdAt);
});

test("parses what it created and strips unknown keys", () => {
  const item = createCredentialItem(
    {
      kind: "login",
      name: "Mail",
      urls: ["https://mail.example"],
      oneTimePassword: "otpauth://totp/Mail?secret=JBSWY3DPEHPK3PXP",
      fields: [{ name: "Recovery", value: "1234", hidden: true }],
      attachments: [{ id: "one", name: "key.txt", mediaType: "text/plain", data: "aGk", size: 2 }],
      passwordHistory: [{ password: "old", changedAt: "2026-01-01T00:00:00.000Z" }],
      passkeys: [
        {
          relyingPartyIdentifier: "mail.example",
          relyingPartyName: "Mail",
          userName: "ana",
          userHandle: "dXNlcg",
          credentialIdentifier: "Y3JlZA",
          privateKey: "cHJpdmF0ZQ",
          signCount: 3,
          discoverable: true,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    },
    { now: NOW },
  );
  expect(parseCredentialItem(JSON.parse(JSON.stringify(item)))).toEqual({ ok: true, item });
  expect(parseCredentialItem({ ...item, extra: "ignored" })).toEqual({ ok: true, item });
});

test("refuses content that isn't an item, naming fields but never values", () => {
  const refusal = parseCredentialItem({ ...createCredentialItem({ kind: "login" }), password: 42, urls: ["secret"] });
  expect(refusal).toMatchObject({ ok: false, reason: "invalid" });
  expect(refusal.ok === false && refusal.issues).toEqual(["password: invalid_type"]);
  expect(parseCredentialItem("text")).toMatchObject({ ok: false, reason: "invalid", issues: [": invalid_type"] });
  expect(parseCredentialItem({ ...createCredentialItem({ kind: "note" }), kind: "wifi" })).toMatchObject({
    ok: false,
    reason: "invalid",
  });
  expect(parseCredentialItem({ ...createCredentialItem({ kind: "note" }), createdAt: "yesterday" })).toMatchObject({
    ok: false,
    reason: "invalid",
  });
  expect(JSON.stringify(refusal)).not.toContain("secret");
});

test("refuses a newer version", () => {
  expect(parseCredentialItem({ ...createCredentialItem({ kind: "note" }), version: 2 })).toEqual({
    ok: false,
    reason: "unsupported-version",
    issues: [],
  });
});

test("refuses attachments whose size doesn't match their data, or that aren't base64url", () => {
  const item = createCredentialItem({ kind: "note" });
  const attachment = { id: "one", name: "a", mediaType: "text/plain", data: "aGk", size: 3 };
  expect(parseCredentialItem({ ...item, attachments: [attachment] })).toMatchObject({
    ok: false,
    reason: "invalid",
    issues: ["attachments.0.size: custom"],
  });
  expect(parseCredentialItem({ ...item, attachments: [{ ...attachment, data: "a+k=", size: 2 }] })).toMatchObject({
    ok: false,
    reason: "invalid",
  });
  expect(parseCredentialItem({ ...item, attachments: [{ ...attachment, data: "aGkhh", size: 3 }] })).toMatchObject({
    ok: false,
    reason: "invalid",
  });
});

test("keeps attachments at their limit and refuses one byte more", () => {
  expect(ATTACHMENT_MAXIMUM_SIZE).toBe(512 * 1024);
  const half = ATTACHMENT_MAXIMUM_SIZE / 2;
  const attachment = (id: string, size: number) => ({
    id,
    name: id,
    mediaType: "application/octet-stream",
    data: base64Url(size),
    size,
  });
  const item = createCredentialItem({ kind: "note" });
  expect(parseCredentialItem({ ...item, attachments: [attachment("a", half), attachment("b", half)] }).ok).toBe(true);
  expect(parseCredentialItem({ ...item, attachments: [attachment("a", half), attachment("b", half + 1)] })).toEqual({
    ok: false,
    reason: "attachment-too-large",
    issues: [],
  });
  expect(() =>
    createCredentialItem({ kind: "note", attachments: [attachment("a", ATTACHMENT_MAXIMUM_SIZE + 1)] }),
  ).toThrow(expect.objectContaining({ reason: "attachment-too-large" }));
});

test("keeps an item at its padded maximum and refuses one byte more", () => {
  expect(CREDENTIAL_ITEM_MAXIMUM_SIZE).toBe(1024 * 1024 - 4);
  const empty = createCredentialItem({ kind: "note" });
  const room = CREDENTIAL_ITEM_MAXIMUM_SIZE - credentialItemSize(empty);
  const full = { ...empty, note: "é".repeat(Math.floor(room / 2)) + "x".repeat(room % 2) };
  expect(credentialItemSize(full)).toBe(CREDENTIAL_ITEM_MAXIMUM_SIZE);
  expect(parseCredentialItem(full).ok).toBe(true);
  expect(parseCredentialItem({ ...full, note: `${full.note}x` })).toEqual({
    ok: false,
    reason: "item-too-large",
    issues: [],
  });
  const error = (() => {
    try {
      createCredentialItem({ kind: "note", note: `${full.note}x` });
    } catch (caught) {
      return caught;
    }
  })();
  expect(error).toBeInstanceOf(CredentialItemError);
  expect(error).toMatchObject({ reason: "item-too-large", message: "credential item refused: item-too-large" });
});

test("keeps the default of a value given as undefined", () => {
  const item = createCredentialItem({ kind: "login", createdAt: undefined, username: undefined }, { now: NOW });
  expect(item).toMatchObject({ createdAt: "2027-01-04T10:00:00.000Z", username: "" });
});
