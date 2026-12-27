/** The clipboard `copyWithClear` writes to: the browser's `navigator.clipboard`, an extension's or an app's. */
export type ClipboardTarget = { writeText: (text: string) => Promise<void>; readText?: () => Promise<string> };

/** Timers to use instead of the platform's. */
export type Timers = {
  setTimer: (callback: () => void, delay: number) => unknown;
  clearTimer: (handle: unknown) => void;
};
