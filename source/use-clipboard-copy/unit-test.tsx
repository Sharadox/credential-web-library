// @vitest-environment happy-dom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useClipboardCopy } from "@sharadox/credential-web-library/use-clipboard-copy";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const clipboardOf = () => {
  let held = "";
  return {
    writeText: vi.fn(async (text: string) => {
      held = text;
    }),
    readText: vi.fn(async () => held),
    held: () => held,
  };
};

test("copies, then clears the clipboard after the delay asked for", async () => {
  vi.useFakeTimers();
  const clipboard = clipboardOf();
  const { result } = renderHook(() => useClipboardCopy({ clipboard, after: 10_000 }));
  expect(await act(() => result.current.copy("hunter2"))).toBe(true);
  expect(clipboard.held()).toBe("hunter2");
  await act(async () => vi.advanceTimersByTime(9_999));
  expect(clipboard.held()).toBe("hunter2");
  await act(async () => vi.advanceTimersByTimeAsync(1));
  expect(clipboard.held()).toBe("");
});

test("uses the browser's clipboard by default, 30 seconds, and says false when the copy is refused", async () => {
  vi.useFakeTimers();
  const clipboard = clipboardOf();
  Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true });
  const { result } = renderHook(() => useClipboardCopy());
  expect(result.current.after).toBe(30_000);
  await act(() => result.current.copy("code"));
  await act(async () => vi.advanceTimersByTimeAsync(30_000));
  expect(clipboard.held()).toBe("");
  clipboard.writeText.mockRejectedValueOnce(new Error("refused"));
  expect(await act(() => result.current.copy("code"))).toBe(false);
});

test("a newer copy cancels the older one's clearing, so only the newest clears", async () => {
  vi.useFakeTimers();
  const clipboard = clipboardOf();
  const { result } = renderHook(() => useClipboardCopy({ clipboard, after: 1_000 }));
  await act(() => result.current.copy("first"));
  await act(async () => vi.advanceTimersByTime(500));
  await act(() => result.current.copy("second"));
  await act(async () => vi.advanceTimersByTimeAsync(600));
  expect(clipboard.held()).toBe("second");
  expect(clipboard.readText).not.toHaveBeenCalled();
  await act(async () => vi.advanceTimersByTimeAsync(400));
  expect(clipboard.held()).toBe("");
});
