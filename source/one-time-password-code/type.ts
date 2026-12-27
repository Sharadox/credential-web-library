import type { ClipboardTarget } from "@sharadox/credential-web-library/clipboard-clear/type";
import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/** What `OneTimePasswordCode` takes. */
export type OneTimePasswordCodeProperties = {
  locale: CredentialLocale;
  /** A login's `oneTimePassword`: an `otpauth://totp/…` URI or a bare base32 secret. */
  uri: string;
  /** Milliseconds before a copied code is cleared (30 seconds unless told). */
  clipboardClearAfter?: number;
  clipboard?: ClipboardTarget;
  /** WebCrypto (the platform's unless told). */
  crypto?: Crypto;
};
