import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/** How long the vaults stay open without use (minutes), and a copied secret on the clipboard (seconds). */
export type LockSettingValue = { lockAfter: number; clipboardClearAfter: number };

/** What `LockSetting` takes. */
export type LockSettingProperties = {
  locale: CredentialLocale;
  /** The setting as the site keeps it (`DEFAULT_LOCK_SETTING` until the person chooses). */
  value: LockSettingValue;
  /** Keeps a new choice (in the browser, or the account): a rejection takes it back, with a notification. */
  onChange: (value: LockSettingValue) => Promise<unknown> | void;
};
