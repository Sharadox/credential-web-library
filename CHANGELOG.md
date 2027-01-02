# Changelog

What changed in each version of `@sharadox/credential-web-library`, newest first.

## 0.7.1

Documentation from its JSDoc: documentation.json, llms.txt and a short README, written by documentation-generate; a shorter agent guide.

## 0.7.0

An item that fails its check never closes its vault: the store lists it in refused with the reason unverified (itemRead throws it), shown by the new ItemUnverifiedNotice as "N Items Can't Be Verified". Items of a member whose account was deleted still open (end-to-end-encryption-web-library 0.6); anonymous former members stay out of the share dialog.

## 0.6.0

VaultRotationNotice asks for a vault's new key after a member leaves: Renew Key (folderRotate) for members who share it, Waiting for a New Key for the others. Writes to such a vault are refused by the folder API with the reason `rotation`, which says "This vault needs a new key first."; ItemPanel and VaultShareDialog keep its changes closed until then. VaultShareDialog's client now needs folderRotate. Needs @sharadox/end-to-end-encryption-web-library 0.5.1, whose server answers `rotation` itself.

## 0.5.0

explainCredentialError reads the account system's refusal on a folder API 403 (end-to-end-encryption 0.4's FolderApiError.refusal) and says why: prohibition (no changes for now; reading and exporting still work), authorization (this Access isn't allowed), authentication (sign in again, then retry), closed (not open to the account yet), in CREDENTIAL_WORDS.refusal; without one, the words are as before. Pins end-to-end-encryption 0.4.0-may-enforce.24.

## 0.4.2

Check for Leaks never crashes: hashing that throws (no WebCrypto, a refused digest), a fetch that throws (a Content Security Policy block, offline) and an unreadable body all give { failed: true }, and PasswordBreachButton turns a check that throws or rejects into Couldn't check, always clearing its spinner.

## 0.4.1

The Vaults description says vaults (cofres), never folders (pastas): "Safe places for your items…"; a test keeps every phrase that way.

## 0.4.0

Check for Leaks: checkPasswordBreach (password-breach-check) asks Have I Been Pwned's Pwned Passwords range API by k-anonymity, sending only the first 5 characters of the password's SHA-1 (padded, no cookies, cache or referrer) and comparing the rest on the device; a failure reads as Couldn't check, never safe. PasswordBreachButton (password-breach-button) runs it only when pressed, under a login's password in ItemPanel and under the password field in ItemForm, with its words in en and pt. Browser tests capture the one request and check it carries only the prefix.

## 0.3.1

Item fields fit phones: each value takes its row, with its Show and Copy buttons beside it while both fit, else under it and icon-only when their words don't fit; the one-time code's groups and countdown never split, and its copy button fits like the others. Playwright browser and visual tests of the item panel (desktop, phone, 320 px, sideways).

## 0.3.0

The Personal vault is the account's one default folder: vaultEnsure makes it with default: true and, when another tab or device made it first (default-exists), uses the listed default; Vault.default says which; a vault only named Personal doesn't count. end-to-end-encryption-web-library 0.3.0-development.17.

## 0.2.2

Moves to interface-web-library 0.7.1-development.134, the build account-web-library 0.36.0 pins, so one ToastProvider serves both.

## 0.2.1

Logins show a web address field from the start (more added and removed), each checked as an http or https address or a bare host; the item panel shows every web address as a link opening in a new tab with its own copy button. VaultShareDialog shows account members by their handle through the new `resolveHandle`, and a `rate-limited` refusal (too many lookups) asks the person to wait a minute.

## 0.2.0

Interface pieces for web and extension clients: VaultMenu, ItemTable, ItemPanel, ItemField, ItemForm, OneTimePasswordCode, PasswordGenerator, ImportPanel, ExportPanel, VaultShareDialog and LockSetting, with English and Portuguese words (credential-words), the useInactivityLock and useClipboardCopy hooks, CopyClearButton, and rateEntropy for a generated password's strength. Moves to end-to-end-encryption-web-library 0.1.2-development.11.

## 0.1.0

The credential core: the item model with its size limits, one-time passwords (RFC 6238, otpauth URIs), password and passphrase generation with entropy and a strength estimate, RFC 4180 CSV, importers for Google Passwords and Chrome, Proton Pass and Bitwarden, exporters to Bitwarden and Google Passwords, the credential store of vaults and items over the end-to-end encrypted folder client, item search, address matching, clipboard clearing and the inactivity lock. Started from the Sharadox library template.
