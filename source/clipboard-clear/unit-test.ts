import { expect, test, vi } from "vitest";
import { copyWithClear } from "@sharadox/credential-web-library/clipboard-clear";

const fakeTimers = () => {
  const pending = new Map<number, () => void>();
  let next = 0;
  return {
    pending,
    setTimer: (callback: () => void, delay: number) => {
      next += 1;
      pending.set(next, callback);
      delays.push(delay);
      return next;
    },
    clearTimer: (handle: unknown) => {
      pending.delete(handle as number);
    },
    run: async () => {
      for (const [handle, callback] of [...pending]) {
        pending.delete(handle);
        callback();
      }
      await new Promise((resolve) => setTimeout(resolve, 0));
    },
  };
};
const delays: number[] = [];

const clipboardOf = (initial = "") => {
  let text = initial;
  return {
    writeText: vi.fn(async (value: string) => {
      text = value;
    }),
    readText: vi.fn(async () => text),
    current: () => text,
    set: (value: string) => {
      text = value;
    },
  };
};

test("copies, then clears after 30 seconds when the clipboard still holds the value", async () => {
  const timers = fakeTimers();
  const clipboard = clipboardOf();
  await copyWithClear({ clipboard, value: "secret", ...timers });
  expect(clipboard.current()).toBe("secret");
  expect(delays.at(-1)).toBe(30_000);
  await timers.run();
  expect(clipboard.current()).toBe("");
});

test("leaves what the person copied since", async () => {
  const timers = fakeTimers();
  const clipboard = clipboardOf();
  await copyWithClear({ clipboard, value: "secret", after: 5000, ...timers });
  expect(delays.at(-1)).toBe(5000);
  clipboard.set("their own text");
  await timers.run();
  expect(clipboard.current()).toBe("their own text");
});

test("clears without asking when the clipboard can't be read", async () => {
  const timers = fakeTimers();
  const clipboard = clipboardOf();
  await copyWithClear({ clipboard: { writeText: clipboard.writeText }, value: "secret", ...timers });
  clipboard.set("anything");
  await timers.run();
  expect(clipboard.current()).toBe("");
  const refusing = { writeText: clipboard.writeText, readText: async () => Promise.reject(new Error("denied")) };
  await copyWithClear({ clipboard: refusing, value: "secret", ...timers });
  clipboard.set("anything");
  await timers.run();
  expect(clipboard.current()).toBe("");
});

test("cancels the clear, and never throws when clearing fails", async () => {
  const timers = fakeTimers();
  const clipboard = clipboardOf();
  const cancel = await copyWithClear({ clipboard, value: "secret", ...timers });
  cancel();
  await timers.run();
  expect(clipboard.current()).toBe("secret");
  const failing = {
    writeText: vi.fn(async (value: string) => {
      if (value === "") throw new Error("not focused");
    }),
  };
  await copyWithClear({ clipboard: failing, value: "secret", ...timers });
  await expect(timers.run()).resolves.toBeUndefined();
});

test("uses the platform's timers by default", async () => {
  vi.useFakeTimers();
  try {
    const clipboard = clipboardOf();
    await copyWithClear({ clipboard, value: "secret", after: 1000 });
    await vi.advanceTimersByTimeAsync(1000);
    expect(clipboard.current()).toBe("");
    const cancel = await copyWithClear({ clipboard, value: "kept", after: 1000 });
    cancel();
    await vi.advanceTimersByTimeAsync(1000);
    expect(clipboard.current()).toBe("kept");
  } finally {
    vi.useRealTimers();
  }
});
