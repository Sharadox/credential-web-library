// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import {
  CLIPBOARD_CLEAR_SECONDS,
  DEFAULT_LOCK_SETTING,
  LOCK_AFTER_MINUTES,
  LockSetting,
} from "@sharadox/credential-web-library/lock-setting";

afterEach(cleanup);

const draw = (onChange: React.ComponentProps<typeof LockSetting>["onChange"], locale: "en" | "pt" = "en") =>
  render(
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      <LockSetting locale={locale} value={DEFAULT_LOCK_SETTING} onChange={onChange} />
    </ToastProvider>,
  );

const choose = async (box: string, option: string) => {
  fireEvent.click(screen.getByRole("combobox", { name: box }));
  await act(async () => fireEvent.click(screen.getByRole("option", { name: option })));
};

test("5 minutes and 30 seconds unless told; the choices", () => {
  expect(DEFAULT_LOCK_SETTING).toEqual({ lockAfter: 5, clipboardClearAfter: 30 });
  expect(LOCK_AFTER_MINUTES).toEqual([1, 5, 15, 30, 60]);
  expect(CLIPBOARD_CLEAR_SECONDS).toEqual([10, 30, 60, 90]);
  draw(() => {});
  expect(screen.getByRole("combobox", { name: "Lock After" }).textContent).toBe("5 Minutes");
  expect(screen.getByRole("combobox", { name: "Clear the Clipboard After" }).textContent).toBe("30 Seconds");
});

test("each choice shows at once and is handed over to be kept", async () => {
  const onChange = vi.fn(async () => {});
  draw(onChange);
  await choose("Lock After", "1 Minute");
  expect(onChange).toHaveBeenLastCalledWith({ lockAfter: 1, clipboardClearAfter: 30 });
  await choose("Clear the Clipboard After", "90 Seconds");
  expect(onChange).toHaveBeenLastCalledWith({ lockAfter: 1, clipboardClearAfter: 90 });
  expect(screen.getAllByText("Saved.").length).toBeGreaterThan(0);
});

test("a choice the site couldn't keep goes back, with why", async () => {
  draw(async () => {
    throw new Error("storage full");
  }, "pt");
  await choose("Bloquear Após", "60 Minutos");
  expect(screen.getByRole("combobox", { name: "Bloquear Após" }).textContent).toBe("5 Minutos");
  expect(screen.getByRole("alert").textContent).toContain("Algo correu mal.");
});

test("a new setting from the site replaces the one shown", () => {
  const { rerender } = draw(() => {});
  rerender(
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      <LockSetting locale="en" value={{ lockAfter: 15, clipboardClearAfter: 10 }} onChange={() => {}} />
    </ToastProvider>,
  );
  expect(screen.getByRole("combobox", { name: "Lock After" }).textContent).toBe("15 Minutes");
});
