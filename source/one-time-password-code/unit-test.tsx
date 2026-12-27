// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { OneTimePasswordCode } from "@sharadox/credential-web-library/one-time-password-code";
import { createTestClipboard } from "@sharadox/credential-web-library/test-fixture/clipboard";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

// RFC 6238's SHA-1 secret: at 59 seconds its 8-digit code is 94287082, at 1111111109 seconds 07081804.
const SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const uri = (digits: number) => `otpauth://totp/Bank:ana?secret=${SECRET}&digits=${digits}&period=30`;

/** Lets WebCrypto's work (off the faked timers) finish, until the text shows. */
const settle = async (text: string) => {
  for (let tries = 0; tries < 200 && !screen.queryByText(text); tries++)
    await act(() => new Promise((resolve) => setImmediate(resolve)));
  return screen.getByText(text);
};

const draw = async (value: string, locale: "en" | "pt" = "en") => {
  const clipboard = createTestClipboard();
  await act(async () =>
    render(
      <ToastProvider label="Notifications" dismissLabel="Dismiss">
        <OneTimePasswordCode locale={locale} uri={value} clipboard={clipboard} />
      </ToastProvider>,
    ),
  );
  return clipboard;
};

test("shows the current code in two groups, the time left, and the next code at the period's end", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
  vi.setSystemTime(57_000);
  await draw(uri(6));
  expect(await settle("287 082")).toBeTruthy();
  expect(screen.getByRole("timer").textContent).toBe("3 s left");
  await act(async () => vi.advanceTimersByTimeAsync(1_000));
  expect(screen.getByRole("timer").textContent).toBe("2 s left");
  await act(async () => vi.advanceTimersByTimeAsync(2_000));
  expect(screen.getByRole("timer").textContent).toBe("30 s left");
  // RFC 4226's code for counter 2, the one of 60 seconds.
  expect(await settle("359 152")).toBeTruthy();
});

test("eight digits as four and four; copying takes the digits alone and clears them after", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
  vi.setSystemTime(59_000);
  const clipboard = await draw(uri(8));
  expect(await settle("9428 7082")).toBeTruthy();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy One-Time Password" })));
  expect(clipboard.held()).toBe("94287082");
  await act(async () => vi.advanceTimersByTimeAsync(30_000));
  expect(clipboard.held()).toBe("");
});

test("seven digits split four and three, in Portuguese", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
  vi.setSystemTime(59_000);
  await draw(uri(7), "pt");
  expect(await settle("4287 082")).toBeTruthy();
  expect(screen.getByRole("timer").textContent).toBe("Faltam 1 s");
});

test("an unreadable setup says so, with nothing to copy", async () => {
  await draw("otpauth://hotp/Bank:ana?secret=" + SECRET);
  expect(screen.getByText("This one-time password can't be read. Edit the item to set it again.")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});
