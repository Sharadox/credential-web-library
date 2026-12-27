# @sharadox/credential-web-library

The core of Sharadox Credentials, a privacy-first, end-to-end encrypted password manager, for web, extension and
mobile clients: the credential item model (logins with one-time passwords and passkeys, notes, cards, identities),
one-time password codes, a password and passphrase generator, importers (Google Passwords and Chrome, Proton Pass,
Bitwarden) and exporters (Bitwarden, Google Passwords), and a store of vaults and items over the end-to-end encrypted
folder client of [`@sharadox/end-to-end-encryption-web-library`](https://github.com/Sharadox/end-to-end-encryption-web-library).

Every module is platform-neutral: none touches `window`, `document`, `navigator`, IndexedDB or `localStorage`, so the
same code runs in a browser, a Chromium extension, a phone app, a server or an AI agent. Platform things (the
clipboard, timers, WebCrypto) are passed in. Nothing logs or sends plaintext. The only cryptography is WebCrypto (HMAC
for one-time passwords, `getRandomValues` for generation) and the encryption library; nothing home-made.

## Install

```sh
pnpm add @sharadox/credential-web-library
```

Node 26 or later, or any current browser. Imports are by module: `@sharadox/credential-web-library/<module>`, its
types at `@sharadox/credential-web-library/<module>/type`.

## Modules

### `credential-item`: the item model

The JSON kept end-to-end encrypted in each folder item (types in `credential-item/type`):

```ts
type CredentialItem = LoginItem | NoteItem | CardItem | IdentityItem;
// every kind:
{ version: 1, kind, name, note, favorite, fields: { name, value, hidden }[],
  attachments: { id, name, mediaType, data /* base64url */, size /* bytes */ }[], createdAt, updatedAt /* ISO 8601 */ }
// login:    username, email, password, urls: string[], oneTimePassword: string | null /* otpauth://totp/… */,
//           passwordHistory: { password, changedAt }[],
//           passkeys: { relyingPartyIdentifier, relyingPartyName, userName, userHandle, credentialIdentifier,
//                       privateKey /* PKCS#8 base64url */, signCount, discoverable, createdAt }[]
// card:     holder, number, expiryMonth ("01"–"12" or ""), expiryYear (four digits or ""), securityCode, pin,
//           brand (a key: "visa", "mastercard", "american-express", "discover", "diners-club", "jcb", "maestro",
//           "union-pay", "ru-pay", "mir", "other", any other in kebab case, or "")
// identity: title, firstName, middleName, lastName, email, telephone, company, addressLine1, addressLine2, city,
//           region, postalCode, country, taxNumber, passportNumber, licenseNumber
```

- `createCredentialItem(input: { kind } & Partial<…>, { now?: Date }): CredentialItemOf<Kind>`: a new item, every
  value not given (or given as `undefined`) at its default; throws a `CredentialItemError` for one the store would
  refuse.
- `parseCredentialItem(content: unknown): { ok: true, item } | { ok: false, reason, issues }`: decrypted content to a
  typed item (unknown keys dropped), or a refusal: `reason` is `invalid`, `unsupported-version`,
  `attachment-too-large` or `item-too-large`; `issues` name the fields (`"password: invalid_type"`), never their
  values.
- `credentialItemSize(content): number`: the UTF-8 bytes of its JSON.
- `CREDENTIAL_ITEM_VERSION` (1), `ATTACHMENT_MAXIMUM_SIZE` (512 KiB of raw bytes per item, all attachments together),
  `CREDENTIAL_ITEM_MAXIMUM_SIZE` (1 MiB − 4 bytes of JSON: the encryption library pads to the next power of two with
  a 4-byte length, so one byte more would pad to 2 MiB, whose ciphertext the folder server refuses).
- `credential-item-error`: `CredentialItemError` (`reason`).

```ts
const login = createCredentialItem({ kind: "login", name: "Bank", username: "ana", urls: ["https://bank.example"] });
const parsed = parseCredentialItem(folderItem.content);
```

### `one-time-password`, `base-32`

Time-based one-time passwords (RFC 6238) over WebCrypto's HMAC: SHA-1, SHA-256 and SHA-512, 6 to 8 digits, any
period. Tested with RFC 6238's appendix B and RFC 4226's vectors.

- `parseOneTimePassword(input: string): OneTimePasswordConfiguration`: an `otpauth://totp/<issuer>:<account>?secret=…`
  URI (issuer, account, secret, algorithm, digits, period) or a bare base32 secret, as many exports hold it (then
  SHA-1, 6 digits, 30 s). Throws a `OneTimePasswordError` (`one-time-password-error`) with `reason`
  `counter-based-unsupported` (`otpauth://hotp/`), `secret-invalid`, `algorithm-unsupported`, `digits-unsupported`,
  `period-invalid` or `malformed`.
- `buildOneTimePasswordUri(configuration): string`.
- `generateOneTimePassword({ configuration, time?: number /* ms */, crypto? }): Promise<string>`.
- `generateCounterOneTimePassword({ key: Uint8Array, counter, algorithm, digits, crypto? }): Promise<string>` (RFC 4226).
- `oneTimePasswordSecondsRemaining({ period, time? }): number`.
- `encodeBase32(bytes, { padding? })`, `decodeBase32(text)` (RFC 4648; spaces, hyphens, lowercase and padding
  tolerated).

```ts
const configuration = parseOneTimePassword(login.oneTimePassword!);
const code = await generateOneTimePassword({ configuration });
```

### `password-generate`, `passphrase-generate`, `password-strength`, `random-index`

- `generatePassword({ length = 20, lowercase, uppercase, digits, symbols = true, excludeLookAlikes = false }, { crypto? })`:
  at least one of each chosen set; characters drawn without bias (rejection sampling), and passwords missing a set
  drawn again, so every valid password is as likely. `RangeError` for impossible settings (length from the number of
  sets to 1024). Sets: `LOWERCASE`, `UPPERCASE`, `DIGITS`, `SYMBOLS` (`!#$%&*+-.:;=?@^_~`), `LOOK_ALIKES` (`0O1lI`).
- `passwordEntropy(options): number`: the exact entropy in bits of those settings (inclusion and exclusion).
- `generatePassphrase({ words = 5, separator = "-", capitalize = false, digit = false }, { crypto? })`: words from
  BIP-39's English list (2048 words, 11 bits each); `digit` adds one digit to one word. `passphraseEntropy(options)`.
- `estimatePasswordStrength(password): { entropy, strength }`: **an estimate only**: log2 of the sets in use per
  character, 1 bit for a repeat or a step (`aa`, `ab`); dictionary words aren't recognized. `strength` is
  `very-weak` (< 28 bits), `weak` (< 40), `fair` (< 60), `strong` (< 90) or `very-strong`.
- `randomIndex(count, { crypto? })`: an unbiased whole number below `count`.

### `csv-parse`, `csv-write`

RFC 4180 (no CSV helper existed in `@sharadox/web-library`).

- `parseCsv(text): string[][]`: quotes, doubled quotes, CRLF, LF or CR, line ends inside quotes, a byte order mark;
  blank lines dropped; throws for an unterminated quote.
- `parseCsvTable(text): { header, records: Record<string, string>[] }`: the header trimmed and lowercased.
- `writeCsv(rows, { lineEnd = "\r\n" }): string`: quotes only what needs it; values written as they are.

### Importers

Each returns `ImportResult` (`credential-import/type`):
`{ vaults: { name, items: CredentialItem[] }[], skipped: { position, name, reason }[] }`. `position` counts the
source's rows or items from 1; `reason` is a kebab-case key, never a display text: `trashed`, `empty`,
`malformed-item`, `item-too-large`, `attachment-too-large`, `invalid`, or `passkey-unsupported` (the item came in
without its passkeys). One bad entry never throws; a whole file that can't be read throws an `ImportError`
(`import-error`) with `reason` `encrypted-export` (export again without a password), `malformed` or
`unsupported-format`. Every importer takes `{ vaultName }`, the vault for items whose source names none: a display
text, so the caller translates it. Attachments aren't imported from any source.

- **`importGooglePasswords(text, { vaultName })`** (`google-password-import`): the CSV of Google Password Manager and
  Chrome, `name,url,username,password,note` (older files without `note`). One vault; each row a login named after
  `name`, else its address's host; rows with no address, username and password are skipped as `empty`.
- **`importProtonPass(input: string | Uint8Array, { vaultName })`** (`proton-pass-import`): Proton Pass's export
  without a password: the zip's bytes (it reads `Proton Pass/data.json` inside), that JSON's text, or the CSV
  (`type,name,url,email,username,password,note,totp,createTime,modifyTime,vault`; older CSVs without `type`, `vault`
  or `email`, where `username` is the email). A PGP-encrypted export is refused (`encrypted-export`).
  - Vaults keep their names. `login` → login (`itemEmail` → email, `itemUsername` → username, the older `username`
    → email, `urls`, `totpUri` → one-time password; an unusable one is kept as a hidden field), `note` → note,
    `creditCard` → card (`cardType` → brand, `expirationDate` `YYYY-MM` → expiry), `identity` → identity (`fullName`
    split when the names are empty; `socialSecurityNumber` → `taxNumber`; everything else, `extra…Details` and
    `extraSections` → fields). Extra fields keep their names (hidden and one-time password ones hidden; a login
    without its own one-time password takes the first usable one). `pinned` → favorite; times → dates.
  - **Other types become notes**: `alias` (its address in an `aliasEmail` field), `wifi`, `sshKey`, `custom` and any
    newer type, their values as fields named by their keys (passwords, private keys, PINs hidden), sections included.
    Trashed items (`state` 2) are skipped (`trashed`). Passkeys are left out with `passkey-unsupported`: Proton keeps
    them in its own format, not a private key. In the CSV, cards and identities are read from the JSON in their
    `note` (unreadable: `malformed-item`).
- **`importBitwarden(text, { vaultName })`** (`bitwarden-import`): Bitwarden's unencrypted JSON (personal or
  organization). Folders, or collections, become vaults by name; items without one go to `vaultName`. Type 1 login
  (`uris`, `totp`, `fido2Credentials` → passkeys with their PKCS#8 keys, `passwordHistory`), 2 secure note, 3 card
  (`brand` → key, `expMonth` padded), 4 identity (`address2` and `address3` joined, `ssn` → `taxNumber`, `username` →
  a field); 5 SSH key and any newer type become notes with their values as fields. Custom fields keep their names
  (hidden stay hidden, booleans as `true`/`false`, linked ones left out). Items with a `deletedDate` are skipped
  (`trashed`). Encrypted or password-protected exports are refused.

### Exporters

- **`exportBitwarden(vaults, { identifier? }): string`** (`bitwarden-export`): Bitwarden's unencrypted JSON, which
  Bitwarden and most password managers import, so nobody is locked in. Each vault a folder; every kind in its shape,
  with fields, favorite, dates, password history and passkeys. It round-trips through `importBitwarden` (tested).
  Bitwarden has no place for a login's email beside its username (the username is written, else the email) nor for
  attachments.
- **`exportGooglePasswords(items): string`** (`google-password-export`): Chrome's CSV of the logins
  (`name,url,username,password,note`), the first address of each; other kinds, one-time passwords and passkeys have
  no place in it.
- `bitwarden-card-brand`: `BITWARDEN_CARD_BRANDS`, `brandFromBitwarden(brand)`.
- `credential-import`: the importers' building blocks: `createImportCollector()`, `importText`, `importDate`,
  `importOneTimePassword`, `importValueFields`.

### `credential-store`: vaults and items

`createCredentialStore({ client: FolderClient, now?, pageSize = 100 }): CredentialStore`, over
`createFolderClient` from `@sharadox/end-to-end-encryption-web-library/folder-client`. Vaults are folders whose
encrypted metadata is `{ version: 1, name, color?, description? }` (`VAULT_METADATA_VERSION`); items are folder items
holding a credential item. Everything is encrypted, signed and checked by the client: a ciphertext the server swapped
or a key wrap it forged is refused (the call rejects). Content that decrypts but isn't valid comes back in `refused`
(`{ id, reason }`) instead of failing the list. Items are checked, sizes included, before anything is sent.

- `vaultList(): Promise<{ vaults: Vault[], refused }>`; `Vault` is `{ id, name, color, description, permission,
owner, invitation, rotation }`.
- `vaultCreate({ name, color?, description? }): Promise<string>`; `vaultEnsure({ name }): Promise<Vault>` (the
  account's first own vault, made with that name, a display text, when it has none); `vaultRename({ vaultId, name,
color?, description? })`; `vaultDelete({ vaultId })`.
- `itemList({ vaultId }): Promise<{ items: StoredItem[], refused }>` (every page; `StoredItem` is `{ id, vaultId,
item, deleted }`); `itemRead({ itemId })` (throws a `CredentialItemError` for invalid content).
- `itemCreate({ vaultId, item }): Promise<string>`; `itemWrite({ itemId, item }): Promise<CredentialItem>` keeps
  `createdAt`, sets `updatedAt`, and when a login's password changes puts the old one first in `passwordHistory`
  (at most `PASSWORD_HISTORY_LIMIT`, 20).
- `itemMove({ itemId, vaultId })`, `itemDelete({ itemId })` (to the trash), `itemRestore({ itemId })`.
- `importInto({ result, vaultIds?, onProgress? }): Promise<{ created, vaults: { name, id }[] }>`: each imported vault
  with items into the vault `vaultIds[name]` names, or a new vault of its name; `onProgress({ done, total })`.
- `exportAll(): Promise<{ vaults, refused }>`: every accepted vault and its items not in the trash, ready for an
  exporter.

Sharing, invitations and agents go through the folder client itself (`memberAdd`, `memberAccept`, `memberRemove`):
an agent's artificial-intelligence Access reads and writes only the vaults shared with it.

```ts
const store = createCredentialStore({ client: createFolderClient({ address, identity }) });
const personal = await store.vaultEnsure({ name: translate("vault.personal") });
const result = importBitwarden(await file.text(), { vaultName: translate("vault.imported") });
await store.importInto({ result, vaultIds: { [personal.name]: personal.id }, onProgress: showProgress });
const json = exportBitwarden((await store.exportAll()).vaults);
```

### `item-search`, `url-match`

- `searchItems(entries, query, select?)`: every word of the query, ignoring case, in the name, note, or a login's
  username, email or addresses; no fuzzy matching. `select` reads the item of a wrapped entry (`(entry) => entry.item`).
- `matchUrl(savedAddress, pageAddress): "exact" | "subdomain" | null`: the same host, or the page on a subdomain of
  the saved host. Only http and https pages; a saved address without a scheme is https; an https address never fills
  an http page, an http one fills both; a saved port must match. No public suffix list.
- `findLogins(entries, pageAddress, select?)`: the matching logins, exact hosts first.

### `clipboard-clear`, `inactivity-lock`

- `copyWithClear({ clipboard: { writeText, readText? }, value, after = 30_000, setTimer?, clearTimer? }): Promise<() => void>`:
  copies, then empties the clipboard if it still holds the value (or always, when it can't be read); gives a cancel
  function. `CLIPBOARD_CLEAR_DELAY`.
- `createInactivityLock({ after, onLock, timers? }): { touch, stop, lockNow, locked }`: `onLock` runs once after
  `after` milliseconds without a `touch()`.

## License

Sharadox Open Source License (Licença de Código Aberto Sharadox): see [LICENSE.md](LICENSE.md).
