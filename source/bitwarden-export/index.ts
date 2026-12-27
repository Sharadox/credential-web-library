import { uuidVersion7 } from "@sharadox/web-library/identifier/uuid-version-7";
import { decodeBase64Url } from "@sharadox/end-to-end-encryption-web-library/base-64-url";
import { BITWARDEN_CARD_BRANDS } from "@sharadox/credential-web-library/bitwarden-card-brand";
import type { ImportedVault } from "@sharadox/credential-web-library/credential-import/type";
import type { CredentialItem, CredentialPasskey } from "@sharadox/credential-web-library/credential-item/type";

const TYPES = { login: 1, note: 2, card: 3, identity: 4 } as const;
const orNull = (text: string) => text || null;

/** A credential id of 16 bytes as Bitwarden's GUID, any other as `b64.` and base64url. */
const credentialId = (identifier: string): string => {
  let bytes: Uint8Array;
  try {
    bytes = decodeBase64Url(identifier);
  } catch {
    return `b64.${identifier}`;
  }
  if (bytes.length !== 16) return `b64.${identifier}`;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

const fido2Credential = (passkey: CredentialPasskey) => ({
  credentialId: credentialId(passkey.credentialIdentifier),
  keyType: "public-key",
  keyAlgorithm: "ECDSA",
  keyCurve: "P-256",
  keyValue: passkey.privateKey,
  rpId: passkey.relyingPartyIdentifier,
  userHandle: passkey.userHandle,
  userName: passkey.userName,
  counter: String(passkey.signCount),
  rpName: passkey.relyingPartyName,
  userDisplayName: passkey.userName,
  discoverable: String(passkey.discoverable),
  creationDate: passkey.createdAt,
});

const typeData = (item: CredentialItem) => {
  switch (item.kind) {
    case "login":
      return {
        login: {
          fido2Credentials: item.passkeys.map(fido2Credential),
          uris: item.urls.map((uri) => ({ match: null, uri })),
          username: orNull(item.username || item.email),
          password: orNull(item.password),
          totp: item.oneTimePassword,
        },
        passwordHistory: item.passwordHistory.map((entry) => ({
          lastUsedDate: entry.changedAt,
          password: entry.password,
        })),
      };
    case "note":
      return { secureNote: { type: 0 } };
    case "card":
      return {
        card: {
          cardholderName: orNull(item.holder),
          brand: orNull(BITWARDEN_CARD_BRANDS[item.brand] ?? item.brand),
          number: orNull(item.number),
          expMonth: orNull(item.expiryMonth),
          expYear: orNull(item.expiryYear),
          code: orNull(item.securityCode),
        },
      };
    case "identity":
      return {
        identity: {
          title: orNull(item.title),
          firstName: orNull(item.firstName),
          middleName: orNull(item.middleName),
          lastName: orNull(item.lastName),
          address1: orNull(item.addressLine1),
          address2: orNull(item.addressLine2),
          address3: null,
          city: orNull(item.city),
          state: orNull(item.region),
          postalCode: orNull(item.postalCode),
          country: orNull(item.country),
          company: orNull(item.company),
          email: orNull(item.email),
          phone: orNull(item.telephone),
          ssn: orNull(item.taxNumber),
          username: null,
          passportNumber: orNull(item.passportNumber),
          licenseNumber: orNull(item.licenseNumber),
        },
      };
  }
};

/**
 * Writes vaults as Bitwarden's unencrypted JSON export, which Bitwarden and most other password managers import, so
 * nobody is locked in: each vault a folder, each item in its kind's shape with its fields, favorite, dates, password
 * history and passkeys. Bitwarden's format has no place for a login's email beside its username (the username is
 * written, else the email) nor for attachments, which are left out. `identifier` makes the folder and item ids
 * (UUIDv7 by default).
 *
 * @example
 * const json = exportBitwarden(await store.exportAll());
 * download(new Blob([json], { type: "application/json" }), "bitwarden.json");
 */
export function exportBitwarden(
  vaults: ImportedVault[],
  { identifier = () => uuidVersion7() }: { identifier?: () => string } = {},
): string {
  const folders = vaults.map((vault) => ({ id: identifier(), name: vault.name }));
  const items = vaults.flatMap((vault, index) =>
    vault.items.map((item) => ({
      passwordHistory: null,
      revisionDate: item.updatedAt,
      creationDate: item.createdAt,
      deletedDate: null,
      id: identifier(),
      organizationId: null,
      folderId: folders[index]!.id,
      type: TYPES[item.kind],
      reprompt: 0,
      name: item.name,
      notes: orNull(item.note),
      favorite: item.favorite,
      fields: item.fields.map((field) => ({
        name: field.name,
        value: field.value,
        type: field.hidden ? 1 : 0,
        linkedId: null,
      })),
      ...typeData(item),
      collectionIds: null,
    })),
  );
  return JSON.stringify({ encrypted: false, folders, items }, null, 2);
}
