// @vitest-environment happy-dom
import { act, cleanup, fireEvent, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useInactivityLock } from "@sharadox/credential-web-library/use-inactivity-lock";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const visibility = (state: "visible" | "hidden") => {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  fireEvent(document, new Event("visibilitychange"));
};

test("locks after the time without a key, a pointer or a wheel, which start the time again", () => {
  vi.useFakeTimers();
  const onLock = vi.fn();
  renderHook(() => useInactivityLock({ after: 1_000, onLock }));
  act(() => vi.advanceTimersByTime(900));
  fireEvent.keyDown(window, { key: "a" });
  act(() => vi.advanceTimersByTime(900));
  fireEvent.pointerDown(window);
  act(() => vi.advanceTimersByTime(900));
  fireEvent.wheel(window);
  act(() => vi.advanceTimersByTime(900));
  expect(onLock).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(100));
  expect(onLock).toHaveBeenCalledTimes(1);
  fireEvent.keyDown(window, { key: "a" });
  act(() => vi.advanceTimersByTime(5_000));
  expect(onLock).toHaveBeenCalledTimes(1);
});

test("coming back to the page counts as activity; leaving it locks at once only when the site asks", () => {
  vi.useFakeTimers();
  const onLock = vi.fn();
  const { rerender } = renderHook(({ lockOnHide }) => useInactivityLock({ after: 1_000, onLock, lockOnHide }), {
    initialProps: { lockOnHide: false },
  });
  act(() => vi.advanceTimersByTime(900));
  visibility("hidden");
  visibility("visible");
  act(() => vi.advanceTimersByTime(900));
  expect(onLock).not.toHaveBeenCalled();
  rerender({ lockOnHide: true });
  visibility("hidden");
  expect(onLock).toHaveBeenCalledTimes(1);
  visibility("visible");
});

test("locks now on demand, never while disabled, and stops watching when gone", () => {
  vi.useFakeTimers();
  const onLock = vi.fn();
  const { result, rerender, unmount } = renderHook(
    ({ enabled }) => useInactivityLock({ after: 1_000, onLock, enabled }),
    { initialProps: { enabled: false } },
  );
  act(() => vi.advanceTimersByTime(5_000));
  act(() => result.current.lockNow());
  expect(onLock).not.toHaveBeenCalled();
  rerender({ enabled: true });
  act(() => result.current.lockNow());
  expect(onLock).toHaveBeenCalledTimes(1);
  unmount();
  act(() => vi.advanceTimersByTime(5_000));
  expect(onLock).toHaveBeenCalledTimes(1);
});

test("the newest onLock runs, without starting the time again", () => {
  vi.useFakeTimers();
  const first = vi.fn();
  const second = vi.fn();
  const { rerender } = renderHook(({ onLock }) => useInactivityLock({ after: 1_000, onLock }), {
    initialProps: { onLock: first },
  });
  act(() => vi.advanceTimersByTime(600));
  rerender({ onLock: second });
  act(() => vi.advanceTimersByTime(400));
  expect(first).not.toHaveBeenCalled();
  expect(second).toHaveBeenCalledTimes(1);
});
