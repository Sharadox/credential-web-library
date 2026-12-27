import { isRecord } from "@sharadox/web-library/type-guard/is-record";
import { encodeBase64Url } from "@sharadox/end-to-end-encryption-web-library/base-64-url";
import { brandFromBitwarden } from "@sharadox/credential-web-library/bitwarden-card-brand";
import {
  createImportCollector,
  importDate,
  importOneTimePassword,
  importText,
  importValueFields,
} from "@sharadox/credential-web-library/credential-import";
import type { ImportOptions, ImportResult } from "@sharadox/credential-web-library/credential-import/type";
import type {
  CredentialField,
  CredentialItemInput,
  CredentialPasskey,
} from "@sharadox/credential-web-library/credential-item/type";
import { ImportError } from "@sharadox/credential-web-library/import-error";

type Content = Record<string, unknown>;

const LOGIN = 1;
const NOTE = 2;
const CARD = 3;
const IDENTITY = 4;
const HIDDEN_FIELD = 1;
const LINKED_FIELD = 3;
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const record = (value: unknown): Content => (isRecord(value) ? value : {});
const list = (value: unknown): Content[] => (Array.isArray(value) ? value.filter(isRecord) : []);

/** Bitwarden keeps a passkey's credential id as a GUID (its 16 bytes) or `b64.` and base64url. */
const credentialIdentifier = (value: string): string => {
  if (value.startsWith("b64.")) return value.slice(4);
  if (!GUID.test(value)) return value;
  const hex = value.replaceAll("-", "");
  return encodeBase64Url(
    Uint8Array.from({ length: 16 }, (_, index) => parseInt(hex.slice(index * 2, index * 2 + 2), 16)),
  );
};

const passkeyOf = (credential: Content): CredentialPasskey => ({
  relyingPartyIdentifier: importText(credential.rpId),
  relyingPartyName: importText(credential.rpName),
  userName: importText(credential.userName),
  userHandle: importText(credential.userHandle),
  credentialIdentifier: credentialIdentifier(importText(credential.credentialId)),
  privateKey: importText(credential.keyValue),
  signCount: Number(credential.counter) || 0,
  discoverable: credential.discoverable === "true",
  createdAt: importDate(credential.creationDate) ?? new Date().toISOString(),
});

const loginInput = (item: Content, fields: CredentialField[]): CredentialItemInput<"login"> => {
  const login = record(item.login);
  const totp = importText(login.totp);
  let oneTimePassword = importOneTimePassword(totp);
  if (oneTimePassword === undefined) {
    fields.unshift({ name: "totp", value: totp, hidden: true });
    oneTimePassword = null;
  }
  return {
    kind: "login",
    username: importText(login.username),
    password: importText(login.password),
    urls: list(login.uris)
      .map((uri) => importText(uri.uri))
      .filter(Boolean),
    oneTimePassword,
    passwordHistory: list(item.passwordHistory).map((entry) => ({
      password: importText(entry.password),
      changedAt: importDate(entry.lastUsedDate) ?? new Date().toISOString(),
    })),
    passkeys: list(login.fido2Credentials).map(passkeyOf),
    fields,
  };
};

const cardInput = (item: Content): CredentialItemInput<"card"> => {
  const card = record(item.card);
  const month = importText(card.expMonth);
  return {
    kind: "card",
    holder: importText(card.cardholderName),
    brand: brandFromBitwarden(importText(card.brand)),
    number: importText(card.number),
    expiryMonth: month && month.padStart(2, "0"),
    expiryYear: importText(card.expYear),
    securityCode: importText(card.code),
  };
};

const identityInput = (item: Content, fields: CredentialField[]): CredentialItemInput<"identity"> => {
  const identity = record(item.identity);
  const text = (key: string) => importText(identity[key]);
  const username = text("username");
  return {
    kind: "identity",
    title: text("title"),
    firstName: text("firstName"),
    middleName: text("middleName"),
    lastName: text("lastName"),
    addressLine1: text("address1"),
    addressLine2: [text("address2"), text("address3")].filter(Boolean).join(", "),
    city: text("city"),
    region: text("state"),
    postalCode: text("postalCode"),
    country: text("country"),
    company: text("company"),
    email: text("email"),
    telephone: text("phone"),
    taxNumber: text("ssn"),
    passportNumber: text("passportNumber"),
    licenseNumber: text("licenseNumber"),
    fields: [...(username ? [{ name: "username", value: username, hidden: false }] : []), ...fields],
  };
};

/** Another type (an SSH key, a passport, a bank account…): its values as fields. */
const otherFields = (item: Content): CredentialField[] =>
  Object.entries(item).flatMap(([key, value]) =>
    isRecord(value) && key !== "secureNote" ? importValueFields(value, []) : [],
  );

/**
 * Imports Bitwarden's unencrypted JSON export (personal or organization): folders (or collections) become vaults
 * with their names, items without one go to `vaultName`. Logins (addresses, one-time password, passkeys, password
 * history), secure notes, cards and identities map field by field; other types (SSH keys, and any newer one) become
 * notes with their values in fields; custom fields keep their names (hidden ones stay hidden; linked ones are left
 * out); items in the trash are skipped (`trashed`). Attachments aren't in Bitwarden's export. Throws an
 * `ImportError`: `encrypted-export` for an encrypted or password-protected export, `malformed` otherwise.
 *
 * @example
 * const { vaults, skipped } = importBitwarden(await file.text(), { vaultName: "Bitwarden" });
 */
export function importBitwarden(text: string, { vaultName }: ImportOptions): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ImportError("malformed");
  }
  if (isRecord(data) && data.encrypted === true) throw new ImportError("encrypted-export");
  if (!isRecord(data) || !Array.isArray(data.items)) throw new ImportError("malformed");
  const collector = createImportCollector();
  const groups = new Map<string, string>();
  for (const group of [...list(data.folders), ...list(data.collections)]) {
    const name = importText(group.name);
    groups.set(importText(group.id), name);
    collector.vault(name);
  }
  data.items.forEach((entry: unknown, index) => {
    const position = index + 1;
    const item = record(entry);
    if (typeof item.name !== "string") {
      collector.skip(position, "", "malformed-item");
      return;
    }
    if (item.deletedDate) {
      collector.skip(position, item.name, "trashed");
      return;
    }
    const collection = Array.isArray(item.collectionIds) ? importText(item.collectionIds[0]) : "";
    const group = importText(item.folderId) || collection;
    const vault = groups.get(group) ?? vaultName;
    const fields = list(item.fields).flatMap((field) =>
      field.type === LINKED_FIELD
        ? []
        : [{ name: importText(field.name), value: importText(field.value), hidden: field.type === HIDDEN_FIELD }],
    );
    const common = {
      name: item.name,
      note: importText(item.notes),
      favorite: item.favorite === true,
      createdAt: importDate(item.creationDate),
      updatedAt: importDate(item.revisionDate),
    };
    if (item.type === LOGIN) collector.add(vault, position, { ...common, ...loginInput(item, fields) });
    else if (item.type === CARD) collector.add(vault, position, { ...common, ...cardInput(item), fields });
    else if (item.type === IDENTITY) collector.add(vault, position, { ...common, ...identityInput(item, fields) });
    else {
      const extra = item.type === NOTE ? [] : otherFields(item);
      collector.add(vault, position, { ...common, kind: "note", fields: [...extra, ...fields] });
    }
  });
  return collector.result();
}
