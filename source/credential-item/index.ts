import { z } from "zod";
import { CredentialItemError } from "@sharadox/credential-web-library/credential-item-error";
import type {
  CredentialItemInput,
  CredentialItemKind,
  CredentialItemOf,
  CredentialItemParse,
} from "@sharadox/credential-web-library/credential-item/type";

/** The item format this library writes and reads. */
export const CREDENTIAL_ITEM_VERSION = 1;

/**
 * The most an item's attachments may hold together, in bytes before base64url: 512 KiB. Base64url makes them 4/3
 * larger inside the item's JSON, which must stay under `CREDENTIAL_ITEM_MAXIMUM_SIZE`.
 */
export const ATTACHMENT_MAXIMUM_SIZE = 512 * 1024;

/**
 * The most an item's JSON may take, in UTF-8 bytes: 1 MiB less the padding's 4-byte length prefix. The encryption
 * library pads an item to the next power of two, so one byte more would pad to 2 MiB, whose ciphertext the folder
 * server refuses (over 1,400,000 characters).
 */
export const CREDENTIAL_ITEM_MAXIMUM_SIZE = 1024 * 1024 - 4;

const BASE_64_URL = /^[A-Za-z0-9_-]*$/;
const decodedSize = (data: string) => Math.floor((data.length * 3) / 4);

const date = z.iso.datetime({ offset: true });

const attachment = z
  .object({
    id: z.string(),
    name: z.string(),
    mediaType: z.string(),
    data: z.string().regex(BASE_64_URL),
    size: z.number().int().nonnegative(),
  })
  .refine((value) => value.data.length % 4 !== 1, { path: ["data"] })
  .refine((value) => decodedSize(value.data) === value.size, { path: ["size"] });

const base = {
  version: z.literal(CREDENTIAL_ITEM_VERSION),
  name: z.string(),
  note: z.string(),
  favorite: z.boolean(),
  fields: z.array(z.object({ name: z.string(), value: z.string(), hidden: z.boolean() })),
  attachments: z.array(attachment),
  createdAt: date,
  updatedAt: date,
};

const passkey = z.object({
  relyingPartyIdentifier: z.string(),
  relyingPartyName: z.string(),
  userName: z.string(),
  userHandle: z.string(),
  credentialIdentifier: z.string(),
  privateKey: z.string(),
  signCount: z.number().int().nonnegative(),
  discoverable: z.boolean(),
  createdAt: date,
});

const SCHEMA = z.discriminatedUnion("kind", [
  z.object({
    ...base,
    kind: z.literal("login"),
    username: z.string(),
    email: z.string(),
    password: z.string(),
    urls: z.array(z.string()),
    oneTimePassword: z.string().nullable(),
    passwordHistory: z.array(z.object({ password: z.string(), changedAt: date })),
    passkeys: z.array(passkey),
  }),
  z.object({ ...base, kind: z.literal("note") }),
  z.object({
    ...base,
    kind: z.literal("card"),
    holder: z.string(),
    number: z.string(),
    expiryMonth: z.string(),
    expiryYear: z.string(),
    securityCode: z.string(),
    pin: z.string(),
    brand: z.string(),
  }),
  z.object({
    ...base,
    kind: z.literal("identity"),
    title: z.string(),
    firstName: z.string(),
    middleName: z.string(),
    lastName: z.string(),
    email: z.string(),
    telephone: z.string(),
    company: z.string(),
    addressLine1: z.string(),
    addressLine2: z.string(),
    city: z.string(),
    region: z.string(),
    postalCode: z.string(),
    country: z.string(),
    taxNumber: z.string(),
    passportNumber: z.string(),
    licenseNumber: z.string(),
  }),
]);

const KIND_DEFAULTS: { [Kind in CredentialItemKind]: Omit<CredentialItemOf<Kind>, keyof typeof base | "kind"> } = {
  login: { username: "", email: "", password: "", urls: [], oneTimePassword: null, passwordHistory: [], passkeys: [] },
  note: {},
  card: { holder: "", number: "", expiryMonth: "", expiryYear: "", securityCode: "", pin: "", brand: "" },
  identity: {
    title: "",
    firstName: "",
    middleName: "",
    lastName: "",
    email: "",
    telephone: "",
    company: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    region: "",
    postalCode: "",
    country: "",
    taxNumber: "",
    passportNumber: "",
    licenseNumber: "",
  },
};

/**
 * The size of content's JSON in UTF-8 bytes, as it will be encrypted (compare with `CREDENTIAL_ITEM_MAXIMUM_SIZE`).
 *
 * @example
 * credentialItemSize(item) <= CREDENTIAL_ITEM_MAXIMUM_SIZE; // true for an item the store will accept
 */
export function credentialItemSize(content: unknown): number {
  return new TextEncoder().encode(JSON.stringify(content)).length;
}

/**
 * Turns decrypted content into a typed credential item, or a refusal with a kebab-case reason and the fields that
 * failed (their paths and issue codes, never their values). Unknown keys are dropped.
 *
 * @example
 * const parsed = parseCredentialItem(item.content);
 * if (parsed.ok) show(parsed.item);
 * else report(parsed.reason); // "invalid", "unsupported-version", "attachment-too-large", "item-too-large"
 */
export function parseCredentialItem(content: unknown): CredentialItemParse {
  if (
    typeof content === "object" &&
    content !== null &&
    "version" in content &&
    typeof content.version === "number" &&
    content.version > CREDENTIAL_ITEM_VERSION
  ) {
    return { ok: false, reason: "unsupported-version", issues: [] };
  }
  if (credentialItemSize(content) > CREDENTIAL_ITEM_MAXIMUM_SIZE) {
    return { ok: false, reason: "item-too-large", issues: [] };
  }
  const result = SCHEMA.safeParse(content);
  if (!result.success) {
    return {
      ok: false,
      reason: "invalid",
      issues: result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.code}`),
    };
  }
  const attached = result.data.attachments.reduce((total, file) => total + file.size, 0);
  if (attached > ATTACHMENT_MAXIMUM_SIZE) return { ok: false, reason: "attachment-too-large", issues: [] };
  return { ok: true, item: result.data };
}

/**
 * A new item of a kind, every value it isn't given at its default (empty texts and lists, no one-time password),
 * created and updated now. Throws a `CredentialItemError` for an item the store would refuse (too large, invalid).
 *
 * @example
 * const login = createCredentialItem({ kind: "login", name: "Bank", username: "ana", urls: ["https://bank.example"] });
 */
export function createCredentialItem<Kind extends CredentialItemKind>(
  input: CredentialItemInput<Kind>,
  { now = new Date() }: { now?: Date } = {},
): CredentialItemOf<Kind> {
  const time = now.toISOString();
  const item = {
    version: CREDENTIAL_ITEM_VERSION,
    name: "",
    note: "",
    favorite: false,
    fields: [],
    attachments: [],
    createdAt: time,
    updatedAt: time,
    ...KIND_DEFAULTS[input.kind],
    ...Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)),
  };
  const parsed = parseCredentialItem(item);
  if (!parsed.ok) throw new CredentialItemError(parsed.reason);
  return parsed.item as CredentialItemOf<Kind>;
}
