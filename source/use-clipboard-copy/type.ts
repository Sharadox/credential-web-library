import type { ClipboardTarget } from "@sharadox/credential-web-library/clipboard-clear/type";

/** What `useClipboardCopy` takes. */
export type ClipboardCopyOptions = {
  /** Milliseconds before the clipboard is emptied (`CLIPBOARD_CLEAR_DELAY`, 30 seconds, unless told). */
  after?: number;
  /** The clipboard (the browser's `navigator.clipboard` unless told: an extension's or a test's). */
  clipboard?: ClipboardTarget;
};

/** What `useClipboardCopy` gives. */
export type ClipboardCopy = {
  /** Copies the value and schedules the clearing: false when the platform refused the copy. */
  copy: (value: string) => Promise<boolean>;
  /** The delay in use, in milliseconds (to say "clears in 30 s"). */
  after: number;
};
