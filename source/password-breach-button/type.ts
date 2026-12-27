import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";
import type { PasswordBreachResult } from "@sharadox/credential-web-library/password-breach-check/type";

/** What `PasswordBreachButton` takes. */
export type PasswordBreachButtonProperties = {
  locale: CredentialLocale;
  /** The password to check, on this device (only its hash's first 5 characters are sent). */
  password: string;
  /** The check (`checkPasswordBreach` unless told: tests pass their own). */
  check?: (password: string) => Promise<PasswordBreachResult>;
};
