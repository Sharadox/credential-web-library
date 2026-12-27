import type { CredentialItem } from "@sharadox/credential-web-library/credential-item/type";

/** A vault an import found, by the name it had there, with its items. */
export type ImportedVault = { name: string; items: CredentialItem[] };

/**
 * An entry an import left out: its place in the source (1 for the first row or item), its name there, and why, as a
 * kebab-case key: `trashed`, `empty`, `unsupported-type`, `malformed-item`, `item-too-large`, `attachment-too-large`,
 * `invalid`, or `passkey-unsupported` (the item came in without its passkeys).
 */
export type SkippedEntry = { position: number; name: string; reason: string };

/** What every importer returns. */
export type ImportResult = { vaults: ImportedVault[]; skipped: SkippedEntry[] };

/** What every importer takes: the name of the vault for items whose source names none (a display text). */
export type ImportOptions = { vaultName: string };
