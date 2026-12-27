import type { ClipboardTarget } from "@sharadox/credential-web-library/clipboard-clear/type";
import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/** The generator's two kinds: a random password, or a passphrase of random words. */
export type GeneratorMode = "password" | "passphrase";

/** What `PasswordGenerator` takes. */
export type PasswordGeneratorProperties = {
  locale: CredentialLocale;
  /** Use This Password: gets the password (an item form's password field); no button without it. */
  onUse?: (password: string) => void;
  /** The kind shown first: `password` unless told. */
  defaultMode?: GeneratorMode;
  /** Milliseconds before a copied password is cleared (30 seconds unless told). */
  clipboardClearAfter?: number;
  clipboard?: ClipboardTarget;
  /** WebCrypto's `getRandomValues` (the platform's unless told). */
  crypto?: Crypto;
};
