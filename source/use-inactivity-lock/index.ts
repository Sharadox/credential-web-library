"use client";
import { useCallback, useEffect, useRef } from "react";
import { createInactivityLock } from "@sharadox/credential-web-library/inactivity-lock";
import type { InactivityLock } from "@sharadox/credential-web-library/inactivity-lock/type";
import type {
  InactivityLockHook,
  InactivityLockHookOptions,
} from "@sharadox/credential-web-library/use-inactivity-lock/type";

/** What counts as someone being there. */
const ACTIVITY = ["keydown", "pointerdown", "pointermove", "wheel", "touchstart"] as const;

/**
 * Binds `createInactivityLock` to the page: keys, pointers, the wheel and touches start the time again, coming back
 * to the page too; leaving it locks at once when `lockOnHide` says so. `onLock` runs once; unlocking again (a new
 * `enabled` true, or a new `after`) starts a new lock.
 *
 * @example
 * const { lockNow } = useInactivityLock({ after: setting.lockAfter * 60_000, onLock: forgetKeys, enabled: unlocked });
 */
export function useInactivityLock({
  after,
  onLock,
  enabled = true,
  lockOnHide = false,
}: InactivityLockHookOptions): InactivityLockHook {
  const latest = useRef(onLock);
  const lock = useRef<InactivityLock | null>(null);
  useEffect(() => {
    latest.current = onLock;
  }, [onLock]);
  useEffect(() => {
    if (!enabled) return;
    const current = createInactivityLock({ after, onLock: () => latest.current() });
    lock.current = current;
    const touch = () => current.touch();
    const visibility = () => {
      if (document.visibilityState === "visible") current.touch();
      else if (lockOnHide) current.lockNow();
    };
    for (const name of ACTIVITY) window.addEventListener(name, touch, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    return () => {
      current.stop();
      lock.current = null;
      for (const name of ACTIVITY) window.removeEventListener(name, touch);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [after, enabled, lockOnHide]);
  const lockNow = useCallback(() => lock.current?.lockNow(), []);
  return { lockNow };
}
