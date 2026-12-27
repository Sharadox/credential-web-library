import { strFromU8, unzipSync } from "fflate";
import { isRecord } from "@sharadox/web-library/type-guard/is-record";
import {
  createImportCollector,
  importDate,
  importOneTimePassword,
  importText,
  importValueFields,
  type ImportCollector,
} from "@sharadox/credential-web-library/credential-import";
import type { ImportOptions, ImportResult } from "@sharadox/credential-web-library/credential-import/type";
import type { CredentialField, CredentialItemInput } from "@sharadox/credential-web-library/credential-item/type";
import { parseCsvTable } from "@sharadox/credential-web-library/csv-parse";
import { ImportError } from "@sharadox/credential-web-library/import-error";

type Content = Record<string, unknown>;

const TRASHED = 2;
const CARD_BRANDS: Record<number, string> = { 1: "other", 2: "visa", 3: "mastercard", 4: "american-express" };
const IDENTITY_KEYS: Record<string, string> = {
  email: "email",
  phoneNumber: "telephone",
  firstName: "firstName",
  middleName: "middleName",
  lastName: "lastName",
  company: "company",
  streetAddress: "addressLine1",
  city: "city",
  stateOrProvince: "region",
  zipOrPostalCode: "postalCode",
  countryOrRegion: "country",
  socialSecurityNumber: "taxNumber",
  passportNumber: "passportNumber",
  licenseNumber: "licenseNumber",
};

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Proton Pass's extra fields (`{ fieldName, type, data }`) as fields. */
const extraFields = (value: unknown): CredentialField[] =>
  list(value).flatMap((field) => {
    if (!isRecord(field) || !isRecord(field.data)) return [];
    const data = field.data;
    const text = importText(data.content ?? data.totpUri ?? data.timestamp);
    return [
      { name: importText(field.fieldName), value: text, hidden: field.type === "hidden" || field.type === "totp" },
    ];
  });

/** Every other value of a content: texts and numbers as fields named by their key, sections' and extras' fields. */
const contentFields = (content: Content, used: string[]): CredentialField[] =>
  Object.entries(content).flatMap(([key, value]): CredentialField[] => {
    if (used.includes(key)) return [];
    if (key === "sections" || key === "extraSections") {
      return list(value).flatMap((section) => (isRecord(section) ? extraFields(section.sectionFields) : []));
    }
    if (Array.isArray(value)) return extraFields(value);
    return importValueFields({ [key]: value }, []);
  });

const expiry = (date: string, fields: CredentialField[]) => {
  const match = /^(\d{4})-(\d{2})$/.exec(date);
  if (!match) {
    if (date) fields.push({ name: "expirationDate", value: date, hidden: false });
    return { expiryYear: "", expiryMonth: "" };
  }
  return { expiryYear: match[1]!, expiryMonth: match[2]! };
};

const cardInput = (content: Content, fields: CredentialField[]): CredentialItemInput<"card"> => ({
  kind: "card",
  holder: importText(content.cardholderName),
  brand: CARD_BRANDS[Number(content.cardType)] ?? "",
  number: importText(content.number),
  securityCode: importText(content.verificationNumber),
  pin: importText(content.pin),
  ...expiry(importText(content.expirationDate), fields),
  fields,
});

const identityInput = (content: Content): CredentialItemInput<"identity"> => {
  const values: Record<string, string> = {};
  for (const [from, to] of Object.entries(IDENTITY_KEYS)) values[to] = importText(content[from]);
  values.company ||= importText(content.organization);
  const fullName = importText(content.fullName).trim();
  if (!values.firstName && !values.lastName && fullName) {
    const names = fullName.split(/\s+/);
    values.firstName = names[0]!;
    values.lastName = names.length > 1 ? names.at(-1)! : "";
    values.middleName = names.slice(1, -1).join(" ");
  }
  const used = [...Object.keys(IDENTITY_KEYS), "organization", "fullName", "note"];
  return { kind: "identity", ...values, fields: contentFields(content, used) };
};

const loginInput = (content: Content, fields: CredentialField[]): CredentialItemInput<"login"> => {
  // Exports before Proton Pass split the two kept the email as `username`.
  const email = importText(content.itemEmail ?? content.username);
  const username = importText(content.itemUsername);
  const totp = importText(content.totpUri ?? content.totp);
  let oneTimePassword = importOneTimePassword(totp);
  if (oneTimePassword === undefined) {
    fields.unshift({ name: "totpUri" in content ? "totpUri" : "totp", value: totp, hidden: true });
    oneTimePassword = null;
  }
  return {
    kind: "login",
    email,
    username,
    password: importText(content.password),
    urls: list(content.urls).map(importText).filter(Boolean),
    oneTimePassword,
    fields,
  };
};

const importJson = (text: string, { vaultName }: ImportOptions): ImportResult => {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ImportError("malformed");
  }
  if (isRecord(data) && data.encrypted === true) throw new ImportError("encrypted-export");
  if (!isRecord(data) || !isRecord(data.vaults)) throw new ImportError("malformed");
  const vaults = Object.values(data.vaults);
  if (!vaults.every((vault) => isRecord(vault) && Array.isArray(vault.items))) throw new ImportError("malformed");
  const collector = createImportCollector();
  let position = 0;
  for (const vault of vaults as Content[]) {
    const name = importText(vault.name) || vaultName;
    collector.vault(name);
    for (const item of vault.items as unknown[]) {
      position += 1;
      importJsonItem(collector, name, position, item);
    }
  }
  return collector.result();
};

const importJsonItem = (collector: ImportCollector, vault: string, position: number, item: unknown) => {
  const data = isRecord(item) && isRecord(item.data) ? item.data : {};
  const metadata = data.metadata;
  if (!isRecord(item) || !isRecord(metadata) || !isRecord(data.content)) {
    collector.skip(position, isRecord(metadata) ? importText(metadata.name) : "", "malformed-item");
    return;
  }
  const name = importText(metadata.name);
  if (item.state === TRASHED) {
    collector.skip(position, name, "trashed");
    return;
  }
  const content = data.content;
  const extras = list(data.extraFields).filter((field) => isRecord(field) && isRecord(field.data)) as Content[];
  const fields = extraFields(extras);
  const common = {
    name,
    note: importText(metadata.note),
    favorite: item.pinned === true,
    createdAt: importDate(item.createTime),
    updatedAt: importDate(item.modifyTime),
  };
  if (data.type === "login") {
    const login = loginInput(content, []);
    // A login without its own one-time password takes the first usable one among its extra fields of type totp.
    const promoted =
      login.oneTimePassword === null
        ? extras.findIndex((field, index) => field.type === "totp" && importOneTimePassword(fields[index]!.value))
        : -1;
    if (promoted !== -1) login.oneTimePassword = importOneTimePassword(fields.splice(promoted, 1)[0]!.value)!;
    login.fields = [...login.fields!, ...fields];
    collector.add(vault, position, { ...common, ...login });
    if (list(content.passkeys).length > 0) collector.skip(position, name, "passkey-unsupported");
  } else if (data.type === "note") {
    collector.add(vault, position, { ...common, kind: "note", fields });
  } else if (data.type === "creditCard") {
    collector.add(vault, position, { ...common, ...cardInput(content, fields) });
  } else if (data.type === "identity") {
    const identity = identityInput(content);
    collector.add(vault, position, { ...common, ...identity, fields: [...identity.fields!, ...fields] });
  } else {
    const alias = importText(item.aliasEmail);
    const aliasFields = alias ? [{ name: "aliasEmail", value: alias, hidden: false }] : [];
    collector.add(vault, position, {
      ...common,
      kind: "note",
      fields: [...aliasFields, ...contentFields(content, []), ...fields],
    });
  }
};

const importCsv = (text: string, { vaultName }: ImportOptions): ImportResult => {
  let table: ReturnType<typeof parseCsvTable>;
  try {
    table = parseCsvTable(text);
  } catch {
    throw new ImportError("malformed");
  }
  if (!["name", "url", "username", "password"].every((column) => table.header.includes(column))) {
    throw new ImportError("malformed");
  }
  const legacyEmail = !table.header.includes("email");
  const collector = createImportCollector();
  table.records.forEach((record, index) => {
    const position = index + 1;
    const { type = "login", name = "", note = "", vault = "" } = record;
    if (Object.values(record).every((value) => value === "")) {
      collector.skip(position, name, "empty");
      return;
    }
    const vaultOf = vault || vaultName;
    const common = { name, createdAt: importDate(record.createtime), updatedAt: importDate(record.modifytime) };
    if (type === "login" || type === "") {
      const content = {
        itemEmail: legacyEmail ? record.username : record.email,
        itemUsername: legacyEmail ? "" : record.username,
        password: record.password,
        urls: record.url!.split(", "),
        totp: record.totp,
      };
      collector.add(vaultOf, position, { ...common, note, ...loginInput(content, []) });
      return;
    }
    if (type === "creditCard" || type === "identity") {
      let content: unknown;
      try {
        content = JSON.parse(note);
      } catch {
        content = null;
      }
      if (!isRecord(content)) {
        collector.skip(position, name, "malformed-item");
        return;
      }
      const input = type === "creditCard" ? cardInput(content, []) : identityInput(content);
      collector.add(vaultOf, position, { ...common, ...input, note: importText(content.note) });
      return;
    }
    const fields = type === "alias" && record.email ? [{ name: "aliasEmail", value: record.email, hidden: false }] : [];
    collector.add(vaultOf, position, { ...common, kind: "note", note, fields });
  });
  return collector.result();
};

const textOf = (input: string | Uint8Array): string => {
  if (typeof input === "string") return input;
  if (input[0] !== 0x50 || input[1] !== 0x4b) return strFromU8(input);
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(input);
  } catch {
    throw new ImportError("malformed");
  }
  const names = Object.keys(files);
  if (names.some((name) => name.endsWith(".pgp"))) throw new ImportError("encrypted-export");
  const data = names.find((name) => name === "data.json" || name.endsWith("/data.json"));
  if (!data) throw new ImportError("malformed");
  return strFromU8(files[data]!);
};

/**
 * Imports a Proton Pass export without a password: the zip it downloads (or the `data.json` inside it), or its CSV
 * (`type,name,url,email,username,password,note,totp,createTime,modifyTime,vault`; older files without `type`,
 * `vault` or `email`). Vaults keep their names (CSV rows without one go to `vaultName`); logins, notes, cards and
 * identities map field by field; other types (alias, wifi, SSH key, custom) become notes with their values in
 * fields; trashed items are skipped (`trashed`); passkeys are left out (`passkey-unsupported`: Proton keeps them in
 * a format of its own); attachments aren't imported. Throws an `ImportError`: `encrypted-export` for a PGP export,
 * `malformed` for anything that isn't Proton Pass's.
 *
 * @example
 * const result = importProtonPass(new Uint8Array(await file.arrayBuffer()), { vaultName: "Proton Pass" });
 */
export function importProtonPass(input: string | Uint8Array, options: ImportOptions): ImportResult {
  const text = textOf(input).replace(/^\uFEFF/, "");
  const start = text.trimStart();
  if (start.startsWith("-----BEGIN PGP")) throw new ImportError("encrypted-export");
  return start.startsWith("{") ? importJson(text, options) : importCsv(text, options);
}
