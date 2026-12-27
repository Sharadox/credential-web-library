import type { Timers } from "@sharadox/credential-web-library/clipboard-clear/type";

/** What `createInactivityLock` takes. */
export type InactivityLockOptions = {
  /** Milliseconds without activity before locking. */
  after: number;
  /** Called once, when it locks: forget the keys there. */
  onLock: () => void;
  timers?: Timers;
};

/** What `createInactivityLock` gives. */
export type InactivityLock = {
  /** Activity: the time starts again. */
  touch: () => void;
  /** Stops watching without locking. */
  stop: () => void;
  /** Locks at once. */
  lockNow: () => void;
  locked: () => boolean;
};
