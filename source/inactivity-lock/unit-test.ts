import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createInactivityLock } from "@sharadox/credential-web-library/inactivity-lock";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

test("locks once after the time without activity, each touch starting the time again", () => {
  const onLock = vi.fn();
  const lock = createInactivityLock({ after: 1000, onLock });
  vi.advanceTimersByTime(900);
  lock.touch();
  vi.advanceTimersByTime(900);
  expect(onLock).not.toHaveBeenCalled();
  expect(lock.locked()).toBe(false);
  vi.advanceTimersByTime(100);
  expect(onLock).toHaveBeenCalledTimes(1);
  expect(lock.locked()).toBe(true);
  lock.touch();
  vi.advanceTimersByTime(5000);
  lock.lockNow();
  expect(onLock).toHaveBeenCalledTimes(1);
});

test("locks at once when asked, and never after being stopped", () => {
  const onLock = vi.fn();
  const lock = createInactivityLock({ after: 1000, onLock });
  lock.lockNow();
  expect(onLock).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(5000);
  expect(onLock).toHaveBeenCalledTimes(1);
  const stopped = vi.fn();
  const other = createInactivityLock({ after: 1000, onLock: stopped });
  other.stop();
  other.touch();
  vi.advanceTimersByTime(5000);
  expect(stopped).not.toHaveBeenCalled();
  other.lockNow();
  expect(stopped).not.toHaveBeenCalled();
});

test("takes injected timers", () => {
  const callbacks: (() => void)[] = [];
  const clearTimer = vi.fn();
  const onLock = vi.fn();
  createInactivityLock({
    after: 10,
    onLock,
    timers: {
      setTimer: (callback) => {
        callbacks.push(callback);
        return callbacks.length;
      },
      clearTimer,
    },
  });
  callbacks[0]!();
  expect(onLock).toHaveBeenCalledTimes(1);
  expect(clearTimer).toHaveBeenCalled();
});
