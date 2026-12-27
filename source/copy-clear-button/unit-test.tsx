// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { CopyClearButton } from "@sharadox/credential-web-library/copy-clear-button";
import { createTestClipboard } from "@sharadox/credential-web-library/test-fixture/clipboard";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const draw = (properties: Partial<React.ComponentProps<typeof CopyClearButton>> = {}) => {
  const clipboard = createTestClipboard();
  render(
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      <CopyClearButton locale="en" value="hunter2" name="Password" clipboard={clipboard} {...properties} />
    </ToastProvider>,
  );
  return clipboard;
};

test("copies the value, says when it clears, and clears it then", async () => {
  vi.useFakeTimers();
  const clipboard = draw();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy Password" })));
  expect(clipboard.held()).toBe("hunter2");
  expect(screen.getByText("Copied. Clears in 30 s.")).toBeTruthy();
  await act(async () => vi.advanceTimersByTimeAsync(30_000));
  expect(clipboard.held()).toBe("");
});

test("its own delay, in Portuguese", async () => {
  const clipboard = createTestClipboard();
  render(
    <ToastProvider label="Notificações" dismissLabel="Dispensar">
      <CopyClearButton locale="pt" value="1234" name="PIN" clipboard={clipboard} after={10_000} />
    </ToastProvider>,
  );
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copiar PIN" })));
  expect(screen.getByText("Copiado. Limpa-se em 10 s.")).toBeTruthy();
});

test("a refused copy says so", async () => {
  const clipboard = draw();
  clipboard.writeText.mockRejectedValueOnce(new Error("no focus"));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy Password" })));
  expect(screen.getByRole("alert").textContent).toContain("Couldn't copy. Please try again.");
});
