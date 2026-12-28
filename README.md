# @sharadox/credential-web-library

The core of Sharadox Credentials, a privacy-first, end-to-end encrypted password manager, for web, extension and
mobile clients: the credential item model (logins with one-time passwords and passkeys, notes, cards, identities),
one-time password codes, a password and passphrase generator, importers (Google Passwords and Chrome, Proton Pass,
Bitwarden) and exporters (Bitwarden, Google Passwords), and a store of vaults and items over the end-to-end encrypted
folder client of [`@sharadox/end-to-end-encryption-web-library`](https://github.com/Sharadox/end-to-end-encryption-web-library).

Every core module is platform-neutral (the interface pieces below are React, for browsers): none touches `window`, `document`, `navigator`, IndexedDB or `localStorage`, so the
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
- `rateEntropy(entropy)`: the same rating for an exact entropy (a generated password's).
- `estimatePasswordStrength(password): { entropy, strength }`: **an estimate only**: log2 of the sets in use per
  character, 1 bit for a repeat or a step (`aa`, `ab`); dictionary words aren't recognized. `strength` is
  `very-weak` (< 28 bits), `weak` (< 40), `fair` (< 60), `strong` (< 90) or `very-strong`.
- `randomIndex(count, { crypto? })`: an unbiased whole number below `count`.

### `password-breach-check`: Have I Been Pwned

- `checkPasswordBreach(password, { fetcher? }): Promise<{ breached: boolean, count: number } | { failed: true }>`:
  whether a password is among Have I Been Pwned's known leaks, by k-anonymity. The password is hashed with SHA-1 on
  the device (`crypto.subtle.digest`: the API's format, not our cryptography), only the hash's first 5 characters
  are sent (`GET https://api.pwnedpasswords.com/range/<PREFIX>`, header `Add-Padding: true`, `credentials: "omit"`,
  `cache: "no-store"`, `referrerPolicy: "no-referrer"`, no key), and the other 35 are compared on the device with the
  suffixes that come back; padding lines (count 0) never match. The password and the full hash never leave the device
  and are never logged. A network failure (a Content Security Policy block included), any answer but 200, or anything that throws, hashing included, is `{ failed: true }`, never "safe"; the promise never rejects. Run it only when
  the person asks.
- `PWNED_PASSWORDS_ORIGIN`: `https://api.pwnedpasswords.com`, the origin a site adds to its `connect-src`.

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
(`{ id, reason }`) instead of failing the list, and so does an item that fails its check (reason `unverified`: signed
by no member's key, or a ciphertext that doesn't open; show it with `ItemUnverifiedNotice`, never its content). An item
a member wrote before their account was deleted still opens: their public keys stay with the vault as an anonymous
former member. Items are checked, sizes included, before anything is sent.

- `vaultList(): Promise<{ vaults: Vault[], refused }>`; `Vault` is `{ id, name, color, description, permission,
owner, default, invitation, rotation }` (`default`: the account's one default vault, its Personal vault;
  `rotation`: someone left it, a member's account or Access deleted, and it waits for its new key).
- `vaultCreate({ name, color?, description? }): Promise<string>`; `vaultEnsure({ name }): Promise<Vault>` (the
  account's default vault, made with that name, a display text, as the folder's default when it has none; a second
  tab or device making it at once gets `default-exists` and uses the listed default, so there is only ever one; a
  vault only named like it doesn't count); `vaultRename({ vaultId, name,
color?, description? })`; `vaultDelete({ vaultId })`.
- `itemList({ vaultId }): Promise<{ items: StoredItem[], refused }>` (every page; `StoredItem` is `{ id, vaultId,
item, deleted }`); `itemRead({ itemId })` (throws a `CredentialItemError` for invalid content, or `unverified`).
- `itemCreate({ vaultId, item }): Promise<string>`; `itemWrite({ itemId, item }): Promise<CredentialItem>` keeps
  `createdAt`, sets `updatedAt`, and when a login's password changes puts the old one first in `passwordHistory`
  (at most `PASSWORD_HISTORY_LIMIT`, 20).
- `itemMove({ itemId, vaultId })`, `itemDelete({ itemId })` (to the trash), `itemRestore({ itemId })`.
- A create, write or move into a vault waiting for its new key is refused by the folder API with a `FolderApiError` whose `reason` is
  `rotation` (status 409), "This vault needs a new key first.", until a member who may share calls the folder
  client's `folderRotate({ folderId })` (`VaultRotationNotice` does).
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

## Interface pieces

React client components for the web application and, later, an extension popup, built only from
[`@sharadox/interface-web-library`](https://github.com/Sharadox/interface-web-library) pieces (cards, sections,
buttons, button groups, dialogs, text fields, selects, checkboxes, tabs, tables, skeletons, notifications, the
`EncryptionBadge`) and [`@sharadox/icon-web-library`](https://github.com/Sharadox/icon-web-library)'s icons. Every
piece takes `locale` (`"en"` or `"pt"`), reads its data from props, writes through the `CredentialStore` (or, for
sharing, the `FolderClient`) passed in, and reports what changed through callbacks. Put an interface `ToastProvider`
above them: every result is a notification (without one they still work, silently). Every change shows at once and
goes back, with an error notification, when the store refuses it. `next`, `react` and `react-dom` are optional peers.

The `prefers-reduced-motion` setting stops the one-time password ring's glide; everything else moves through the
interface pieces' own transitions.

### `credential-words`

- `CREDENTIAL_WORDS`: every text of every piece, `{ en, pt }`, Title Case for titles, labels and buttons.
- `say(words, locale, values?)`: a phrase with its `{name}` values put in.
- `explainCredentialError(error, locale)`: first the account system's `refusal` on a folder API 403
  (end-to-end-encryption's `FolderApiError`: `prohibition`, `authorization`, `authentication`, `closed`, each its own
  words in `CREDENTIAL_WORDS.refusal`), else a known `reason` (the folder API's `forbidden`, `not-found`, `conflict`,
  `unauthorized`, `rotation`; an item's `attachment-too-large`, `item-too-large`, `invalid`, `unsupported-version`; an importer's
  `encrypted-export`, `malformed`, `unsupported-format`) in words, anything else as "Something went wrong"; never the
  error's own message.
- `CREDENTIAL_WORDS.rotation`: `VaultRotationNotice`'s words (`title`, `description`, `renew`, `renewing`,
  `renewed`, `waitingTitle`, `waitingDescription`); `CREDENTIAL_WORDS.error.rotation`: a write refused until then.
- `explainImportSkip(reason, locale)`, `itemCountText(count, locale)`, `sizeText(bytes, locale)`,
  `dateText(iso, locale)`.

### `vault-menu`: `VaultMenu`

```ts
{ locale, store: CredentialStore, vaults: readonly Vault[] | undefined, counts?: Record<vaultId, number>,
  selectedVaultId: string | null, vaultHref: (vaultId: string | null) => string,
  onVaultCreated?: (vaultId) => void, onInvitationOpen?: (vault: Vault) => void,
  look?: "side" | "full", memory?: string, onNavigate?: () => void }
```

The vaults as an interface `SideMenu` of links: All Items (the counts' sum), Your Vaults, Shared With You, each with its
count, the open one marked; Add Vault above them (a dialog asking the name; the new vault shows at once, pending,
until `vaults` holds it); invitations apart, each with Review (`onInvitationOpen`: open `VaultShareDialog`). A skeleton
while `vaults` is undefined.

### `item-table`: `ItemTable`

```ts
{ locale, items: readonly StoredItem[] | undefined, vaults?: readonly Vault[], onItemSelect?: (item) => void,
  itemHref?: (item) => string, onItemAdd?: () => void, onImport?: () => void, trash?: boolean }
```

An interface `DataTable`: kind icon, name (sortable), a line about the item (`itemSummary`: never a secret),
Favorite, and the vault when `vaults` is given. The search filters as it is typed (`searchItems`). Empty: Add Item and
Import; no match: Nothing Found; skeleton rows while `items` is undefined. Items in the trash are left out, or alone
with `trash`.

### `item-panel`: `ItemPanel`

```ts
{ locale, store, item: StoredItem | undefined, vaults: readonly Vault[], back?: { href, label? },
  onEdit?: () => void, onChange?: (item: StoredItem) => void, clipboardClearAfter?: number /* ms */,
  clipboard?: ClipboardTarget, download?: (file: { name, mediaType, content: Uint8Array }) => void,
  breachCheck?: (password: string) => Promise<PasswordBreachResult> /* checkPasswordBreach */ }
```

One item as an interface `DetailPanel`: the back link, its name, its kind (or In the Trash), its vault, dates and the
End-to-End Encrypted badge; Edit (only in a vault it may write to; Restore for an item in the trash) and More Actions:
Move (to another vault it may write to), Delete (to the trash), Restore, each in its own dialog, each shown at once and
handed to `onChange` once the store took it. Tabs: Details (every value with `ItemField`, the one-time password with
`OneTimePasswordCode`, and a login's password followed by `PasswordBreachButton`), Password History, Passkeys and Attachments (each downloadable), the last three only when there
is something in them. In a vault waiting for its new key (`rotation`) nothing changes: no Edit, Move, Delete or
Restore.

### `item-field`: `ItemField`

```ts
{ locale, label, value, hidden?: boolean, address?: boolean, multiline?: boolean, copy?: boolean /* true */,
  clipboardClearAfter?: number, clipboard?: ClipboardTarget }
```

One read-only value, with the compact badge beside its label, a copy button that clears the clipboard after
(`CopyClearButton`), and, for a hidden value, Show / Hide (`aria-pressed`): until shown, the page holds a fixed mask,
never the value. A web address is a `next/link` opening in a new tab through web-library's `newTab()`; an app's
address (`android://…`) stays text. `ItemPanel` shows each of a login's web addresses this way, each with its own copy
button (labelled Web Address, numbered when there are several).

### `item-form`: `ItemForm`

```ts
{ locale, store, vaultId: string, item?: StoredItem, kind?: "login" | "note" | "card" | "identity",
  onChange?: (item: StoredItem | null, state: "pending" | "saved" | "reverted") => void, onCancel: () => void,
  now?: () => Date, crypto?: Crypto, breachCheck?: (password: string) => Promise<PasswordBreachResult> }
```

Create (`kind`, login unless told) or edit (`item`): the kind's fields (a login's password with Show and Generate,
which opens the `PasswordGenerator` in a dialog; its web addresses, one field shown from the start and more added
and removed, each `http://`, `https://` or a bare host such as `example.com` (taken as https; any other scheme is
refused, though an address the item already had, like an imported `android://…`, stays); its one-time password checked;
a card's month from a list and year checked; every identity field), the note, Favorite, custom fields (added,
removed, hidden or not) and attachments (added from files, removed; over `ATTACHMENT_MAXIMUM_SIZE` in all, a clear
error and nothing added). Errors show as they are typed (the name's once Save was pressed). Save calls `onChange`
with `pending` at once (a new item has the id `""` until saved), then `saved` (close the form) or `reverted` (the item
as it was, null for a new one; a notification says why, and the form keeps what was typed).

### `password-breach-button`: `PasswordBreachButton`

```ts
{ locale, password: string, check?: (password: string) => Promise<PasswordBreachResult> /* checkPasswordBreach */ }
```

Check for Leaks: asks only when pressed (a spinner while it runs), then says "Found in N leaks: change it." (danger),
"Not found in known leaks." (success) or "Couldn't check. Try again in a moment." (never shown as safe), with a line
saying that only the first 5 characters of the password's SHA-1 hash go to Have I Been Pwned. A result belongs to its
password: it goes when the password changes, and an answer for an older one is dropped. A `check` that throws or rejects reads as "couldn't check" and the button can be pressed again. Nothing shows without a
password. `ItemPanel` shows it under a login's password and `ItemForm` under the password field, beside Generate.

### `one-time-password-code`: `OneTimePasswordCode`

```ts
{ locale, uri: string, clipboardClearAfter?: number, clipboard?: ClipboardTarget, crypto?: Crypto }
```

The current code in two groups (`287 082`, `9428 7082`), a ring and the seconds left (`role="timer"`), a copy button;
at each period's end the next code. Only this piece draws again each second. A setup it can't read says so.

### `password-generator`: `PasswordGenerator`

```ts
{ locale, onUse?: (password: string) => void, defaultMode?: "password" | "passphrase",
  clipboardClearAfter?: number, clipboard?: ClipboardTarget, crypto?: Crypto }
```

Password (length 8–128, the four sets, the last one kept, avoiding look-alikes) and Passphrase (3–20 words,
separator, capitals, a digit) tabs; the exact entropy (`passwordEntropy`, `passphraseEntropy`) and its strength
(`rateEntropy`); Regenerate, Copy (cleared after) and, with `onUse`, Use This Password. No store needed: it works
alone on a public page. The first password is made on the device after it is drawn, never on a server.

### `import-panel`: `ImportPanel`

```ts
{ locale, store, vaults: readonly Vault[] | undefined,
  onImported?: (result: { created: number; vaults: { name: string; id: string }[] }) => void }
```

The source (Google Passwords CSV, Proton Pass zip/JSON/CSV, Bitwarden JSON), the file (read on the device), a
preview (each imported vault, its count and its destination: the vault of the same name when there is one, else a new
one, or any vault it may write to), what is left out and why, Import with its progress bar (`importInto`'s
`onProgress`), a notification, and a card saying plainly to delete the export file after.

### `export-panel`: `ExportPanel`

```ts
{ locale, store, now?: () => Date, download?: (file: { name, mediaType, content: string }) => void }
```

Download Bitwarden JSON (every vault and item) or Google CSV (logins), each after a dialog warning, with the Not
Encrypted badge, that the file is NOT encrypted. Files are named `credentials-<yyyy-mm-dd>.json` / `.csv`.

### `vault-share-dialog`: `VaultShareDialog`

```ts
{ locale,
  client: Pick<FolderClient, "memberList" | "memberAdd" | "memberSet" | "memberRemove" | "memberAccept" | "folderRotate">,
  resolveAccount: (identifier: string) => Promise<{ accountId: string; fingerprint: string } | null>,
  resolveHandle?: (accountId: string) => Promise<string | null>,
  vault: Vault, open: boolean, onClose: () => void, onChanged?: () => void }
```

Add a Member by Identifier with write, delete and share, saying with the badge that they'll read everything. A folder
knows an account by its account id, never its Identifier (so a rename never breaks a member): the person types the
Identifier, `resolveAccount` finds it (wire it to the account library's public key read), the dialog shows its
fingerprint (as the encryption library groups it, with a copy button) to compare, and Add {name} sends `memberAdd` with
the account id; `null` says "No account with that Identifier." An Agent's Access is added by its Access id at once,
its fingerprint shown after. A refusal with the reason `rate-limited` (too many lookups) tells the person to wait a
minute.
The members (former ones left out), each account shown by its handle (Identifier), never its name: `resolveHandle`
looks each account id up once (the account library's public key read with `?account=`); without it, or when it finds
none, the account id shows. For each: fingerprint, Account or Agent, Owner, Invited, permissions that change at once and
go back when refused, Remove with its warning that the vault's key changes. Without the share permission it is
read-only. For an invitation: its members to compare, and Accept (`memberAccept`, then `onChanged` and `onClose`).
A vault someone left (`rotation`) shows `VaultRotationNotice` first, and no member changes until Renew Key gave it its
new key (then `onChanged`).

### `vault-rotation-notice`: `VaultRotationNotice`

```ts
{ locale, client: Pick<FolderClient, "folderRotate">, vault: Vault, onRotated?: () => void }
```

Where a vault shows (its page, above its items), what a vault someone left needs: when a member's account or Access
is deleted, the server marks the vault `rotation`, and its writes answer 409 until a member who may share gives it a
new key. To a member with the share permission, a card Someone Left This Vault ("Give it a new key so they can't read
anything added next.") with Renew Key, which calls `client.folderRotate({ folderId })` with a spinner on the button,
then says "The vault has a new key.", hides the card and calls `onRotated` (load the vaults again, so the writes
open); a refusal says why (`explainCredentialError`) and keeps the card. To any other member (an invitation too),
Waiting for a New Key ("Someone left this vault. You can read it, and you can add to it again once a member who shares
it renews its key."), with nothing to press; keep that vault's writes (Add Item, Edit, Delete, Rename, member changes)
disabled while `vault.rotation` holds. A vault with its key shows nothing.

```tsx
<VaultRotationNotice locale="en" client={client} vault={vault} onRotated={() => void session.refresh()} />
```

### `item-unverified-notice`: `ItemUnverifiedNotice`

```ts
{ locale, count: number }
```

The card for a vault's items that failed their check (the store's `refused` entries with reason `unverified`): "1 Item
Can't Be Verified" or "N Items Can't Be Verified", saying they were changed or signed by someone who isn't a member and
that everything else in the vault is shown; never anything about the items. Nothing shows for 0.

```tsx
<ItemUnverifiedNotice locale="en" count={listed.refused.filter(({ reason }) => reason === "unverified").length} />
```

### `lock-setting`: `LockSetting`

```ts
{ locale, value: { lockAfter: number /* minutes */, clipboardClearAfter: number /* seconds */ },
  onChange: (value) => Promise<unknown> | void }
```

The Locking card: Lock After (`LOCK_AFTER_MINUTES`: 1, 5, 15, 30, 60) and Clear the Clipboard After
(`CLIPBOARD_CLEAR_SECONDS`: 10, 30, 60, 90); `DEFAULT_LOCK_SETTING` is 5 minutes and 30 seconds. A choice shows at
once; a rejected `onChange` takes it back with a notification.

### Hooks and helpers

- `useInactivityLock({ after /* ms */, onLock, enabled = true, lockOnHide = false }): { lockNow }`
  (`use-inactivity-lock`): `createInactivityLock` bound to keys, pointers, the wheel, touches and coming back to the
  page; `lockOnHide` locks at once when the page is hidden (the site's choice).
- `useClipboardCopy({ after = 30_000, clipboard = navigator.clipboard }): { copy(value): Promise<boolean>, after }`
  (`use-clipboard-copy`): `copyWithClear`; a newer copy cancels the older one's clearing.
- `CopyClearButton({ locale, value, name, after?, clipboard?, look? })` (`copy-clear-button`): copies a secret,
  clears it after, says "Copied. Clears in 30 s.". Interface-web-library's `CopyButton` doesn't clear, so secrets use
  this one (fingerprints use `CopyButton`).
- `ITEM_KIND_ICON`, `itemSummary(item, locale)` (`item-kind`); `downloadFile({ name, content, mediaType })`
  (`file-download`).

## License

Sharadox Open Source License (Licença de Código Aberto Sharadox): see [LICENSE.md](LICENSE.md).
