"use client";
import { useCallback, useRef } from "react";
import { CLIPBOARD_CLEAR_DELAY, copyWithClear } from "@sharadox/credential-web-library/clipboard-clear";
import type { ClipboardCopy, ClipboardCopyOptions } from "@sharadox/credential-web-library/use-clipboard-copy/type";

/**
 * Copies secrets with `copyWithClear`: the clipboard is emptied `after` milliseconds unless it holds something else by
 * then. A newer copy cancels the older one's clearing (the newer clears instead), and the clearing still happens after
 * the piece is gone, so a secret never stays behind.
 *
 * @example
 * const { copy, after } = useClipboardCopy({ after: setting.clipboardClearAfter * 1000 });
 * if (await copy(login.password)) notify(`Copied. Clears in ${after / 1000} s.`);
 */
export function useClipboardCopy({
  after = CLIPBOARD_CLEAR_DELAY,
  clipboard,
}: ClipboardCopyOptions = {}): ClipboardCopy {
  const cancel = useRef<(() => void) | null>(null);
  const copy = useCallback(
    async (value: string) => {
      try {
        const next = await copyWithClear({ clipboard: clipboard ?? navigator.clipboard, value, after });
        cancel.current?.();
        cancel.current = next;
        return true;
      } catch {
        return false;
      }
    },
    [after, clipboard],
  );
  return { copy, after };
}
