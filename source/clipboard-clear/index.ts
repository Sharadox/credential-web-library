import type { ClipboardTarget, Timers } from "@sharadox/credential-web-library/clipboard-clear/type";

/** How long a copied secret stays on the clipboard by default: 30 seconds. */
export const CLIPBOARD_CLEAR_DELAY = 30_000;

/**
 * Copies a value (a password, a code) and empties the clipboard `after` milliseconds, but only if it still holds that
 * value, so something the person copied since stays; a clipboard that can't be read is emptied either way. Gives a
 * function that cancels the clearing. Clearing never throws (a browser may refuse it when the page has no focus).
 * Touches no browser global: pass `navigator.clipboard` or a platform's own.
 *
 * @example
 * const cancel = await copyWithClear({ clipboard: navigator.clipboard, value: login.password });
 */
export async function copyWithClear({
  clipboard,
  value,
  after = CLIPBOARD_CLEAR_DELAY,
  setTimer = (callback, delay) => setTimeout(callback, delay),
  clearTimer = (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
}: { clipboard: ClipboardTarget; value: string; after?: number } & Partial<Timers>): Promise<() => void> {
  await clipboard.writeText(value);
  const clear = async () => {
    try {
      const current = clipboard.readText ? await clipboard.readText().catch(() => value) : value;
      if (current === value) await clipboard.writeText("");
    } catch {
      // The platform refused to write; nothing more can be done.
    }
  };
  const handle = setTimer(() => void clear(), after);
  return () => clearTimer(handle);
}
