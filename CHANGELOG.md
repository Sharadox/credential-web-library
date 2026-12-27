# Changelog

What changed in each version of `@sharadox/credential-web-library`, newest first.

## 0.2.0

Interface pieces for web and extension clients: VaultMenu, ItemTable, ItemPanel, ItemField, ItemForm, OneTimePasswordCode, PasswordGenerator, ImportPanel, ExportPanel, VaultShareDialog and LockSetting, with English and Portuguese words (credential-words), the useInactivityLock and useClipboardCopy hooks, CopyClearButton, and rateEntropy for a generated password's strength. Moves to end-to-end-encryption-web-library 0.1.2-development.11.

## 0.1.0

The credential core: the item model with its size limits, one-time passwords (RFC 6238, otpauth URIs), password and passphrase generation with entropy and a strength estimate, RFC 4180 CSV, importers for Google Passwords and Chrome, Proton Pass and Bitwarden, exporters to Bitwarden and Google Passwords, the credential store of vaults and items over the end-to-end encrypted folder client, item search, address matching, clipboard clearing and the inactivity lock. Started from the Sharadox library template.
