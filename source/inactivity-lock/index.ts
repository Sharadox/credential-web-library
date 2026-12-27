import type { InactivityLock, InactivityLockOptions } from "@sharadox/credential-web-library/inactivity-lock/type";

/**
 * Locks the vault after `after` milliseconds without activity: the caller reports activity with `touch()` (from its
 * own key, pointer or focus events: this module touches no browser global), and `onLock` runs once. After locking or
 * `stop()`, nothing more happens; make a new one when the vault is unlocked again.
 *
 * @example
 * const lock = createInactivityLock({ after: 15 * 60_000, onLock: () => store.forgetKeys() });
 * document.addEventListener("pointerdown", lock.touch);
 */
export function createInactivityLock({
  after,
  onLock,
  timers = {
    setTimer: (callback, delay) => setTimeout(callback, delay),
    clearTimer: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
  },
}: InactivityLockOptions): InactivityLock {
  let handle: unknown;
  let done = false;
  let locked = false;
  const stop = () => {
    timers.clearTimer(handle);
    done = true;
  };
  const lockNow = () => {
    if (done) return;
    stop();
    locked = true;
    onLock();
  };
  const start = () => {
    timers.clearTimer(handle);
    handle = timers.setTimer(lockNow, after);
  };
  start();
  return {
    touch: () => {
      if (!done) start();
    },
    stop,
    lockNow,
    locked: () => locked,
  };
}
