/** A field a person added to an item: a label, its value, and whether the value is hidden until asked for. */
export type CredentialField = { name: string; value: string; hidden: boolean };

/** A small file kept inside an item, its bytes as base64url (no padding). */
export type CredentialAttachment = { id: string; name: string; mediaType: string; data: string; size: number };

/** A password a login used before, and when it was replaced (ISO 8601). */
export type PasswordHistoryEntry = { password: string; changedAt: string };

/** A passkey (WebAuthn credential) kept in a login: binary values are base64url without padding. */
export type CredentialPasskey = {
  relyingPartyIdentifier: string;
  relyingPartyName: string;
  userName: string;
  userHandle: string;
  credentialIdentifier: string;
  /** The private key, PKCS#8, base64url. */
  privateKey: string;
  signCount: number;
  discoverable: boolean;
  createdAt: string;
};

/** What every kind of item has. Dates are ISO 8601. */
export type CredentialItemBase = {
  version: 1;
  name: string;
  note: string;
  favorite: boolean;
  fields: CredentialField[];
  attachments: CredentialAttachment[];
  createdAt: string;
  updatedAt: string;
};

/** A login: a username or email, a password, the addresses it is for, a one-time password and passkeys. */
export type LoginItem = CredentialItemBase & {
  kind: "login";
  username: string;
  email: string;
  password: string;
  urls: string[];
  /** An `otpauth://totp/…` URI, or null. */
  oneTimePassword: string | null;
  passwordHistory: PasswordHistoryEntry[];
  passkeys: CredentialPasskey[];
};

/** A secure note: its text is the item's `note`. */
export type NoteItem = CredentialItemBase & { kind: "note" };

/** A payment card. `expiryMonth` is "01" to "12" and `expiryYear` four digits, or empty. */
export type CardItem = CredentialItemBase & {
  kind: "card";
  holder: string;
  number: string;
  expiryMonth: string;
  expiryYear: string;
  securityCode: string;
  pin: string;
  brand: string;
};

/** A person's identity details. */
export type IdentityItem = CredentialItemBase & {
  kind: "identity";
  title: string;
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  telephone: string;
  company: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  taxNumber: string;
  passportNumber: string;
  licenseNumber: string;
};

/** An item of the password manager: the JSON kept end-to-end encrypted in each folder item. */
export type CredentialItem = LoginItem | NoteItem | CardItem | IdentityItem;

/** The kinds of item. */
export type CredentialItemKind = CredentialItem["kind"];

/** The item of a kind. */
export type CredentialItemOf<Kind extends CredentialItemKind> = Extract<CredentialItem, { kind: Kind }>;

/** What `createCredentialItem` takes: the kind, and any value to set instead of its default. */
export type CredentialItemInput<Kind extends CredentialItemKind> = { kind: Kind } & Partial<
  Omit<CredentialItemOf<Kind>, "kind" | "version">
>;

/**
 * Why content isn't a credential item: `unsupported-version` (written by a newer version), `attachment-too-large`
 * (over `ATTACHMENT_MAXIMUM_SIZE`), `item-too-large` (over `CREDENTIAL_ITEM_MAXIMUM_SIZE`), `invalid` (anything
 * else; `issues` names each field, never its value).
 */
export type CredentialItemRefusalReason = "unsupported-version" | "attachment-too-large" | "item-too-large" | "invalid";

/**
 * Why a stored item can't be read: a refusal of its content, or `unverified`, an item that failed its check (signed
 * by no member's key, or a ciphertext that doesn't open), shown as "Can't Be Verified", never its content.
 */
export type CredentialReadRefusalReason = CredentialItemRefusalReason | "unverified";

/** The result of `parseCredentialItem`. */
export type CredentialItemParse =
  { ok: true; item: CredentialItem } | { ok: false; reason: CredentialItemRefusalReason; issues: string[] };
