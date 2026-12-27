import type { ClipboardTarget } from "@sharadox/credential-web-library/clipboard-clear/type";
import type { CredentialLocale } from "@sharadox/credential-web-library/credential-words/type";

/** What `CopyClearButton` takes. */
export type CopyClearButtonProperties = {
  locale: CredentialLocale;
  /** What is copied. */
  value: string;
  /** What it is, in the reader's language and Title Case ("Password"): the button says "Copy Password". */
  name: string;
  /** Milliseconds before the clipboard is emptied (30 seconds unless told: the Locking setting's choice). */
  after?: number;
  /** The clipboard (the browser's unless told). */
  clipboard?: ClipboardTarget;
  /** The button's look: `plain` beside a field unless told. */
  look?: "primary" | "secondary" | "plain";
};
