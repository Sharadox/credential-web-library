import type { ClipboardTarget } from "@sharadox/credential-web-library/clipboard-clear/type";
import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/** What `ItemField` takes. */
export type ItemFieldProperties = {
  locale: CredentialLocale;
  /** The field's name, in Title Case ("Password"): the row's accessible name. */
  label: string;
  value: string;
  /** Masked until Show (and never in the page before): passwords, card numbers, security codes, PINs. */
  hidden?: boolean;
  /** A web address: a link opening in a new tab (one without a scheme is https). */
  address?: boolean;
  /** Keeps line ends (a note). */
  multiline?: boolean;
  /** A copy button that clears the clipboard after (true unless told). */
  copy?: boolean;
  /** Milliseconds before a copied value is cleared (30 seconds unless told). */
  clipboardClearAfter?: number;
  clipboard?: ClipboardTarget;
};
