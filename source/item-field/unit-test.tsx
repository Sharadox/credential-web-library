// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { ItemField } from "@sharadox/credential-web-library/item-field";
import { createTestClipboard } from "@sharadox/credential-web-library/test-fixture/clipboard";

afterEach(cleanup);

const draw = (properties: Partial<React.ComponentProps<typeof ItemField>>) => {
  const clipboard = createTestClipboard();
  const view = render(
    <ToastProvider label="Notifications" dismissLabel="Dismiss">
      <ItemField locale="en" label="Password" value="hunter2" clipboard={clipboard} {...properties} />
    </ToastProvider>,
  );
  return { clipboard, ...view };
};

test("a hidden value isn't in the page until shown, and hides again", async () => {
  const { clipboard, container } = draw({ hidden: true });
  expect(container.textContent).not.toContain("hunter2");
  const show = screen.getByRole("button", { name: "Show Password" });
  expect(show.getAttribute("aria-pressed")).toBe("false");
  await act(async () => fireEvent.click(show));
  expect(container.textContent).toContain("hunter2");
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Hide Password" })));
  expect(container.textContent).not.toContain("hunter2");
  // Copying never needs it shown.
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy Password" })));
  expect(clipboard.held()).toBe("hunter2");
});

test("a plain value shows at once, named by its label, with the end-to-end badge beside it", () => {
  draw({ label: "Username", value: "ana" });
  const group = screen.getByRole("group", { name: "Username" });
  expect(group.textContent).toContain("ana");
  expect(screen.queryByRole("button", { name: "Show Username" })).toBeNull();
  expect(screen.getByRole("button", { name: "End-to-End Encrypted" })).toBeTruthy();
});

test("an address opens in a new tab, one without a scheme as https", () => {
  draw({ label: "Address", value: "bank.example", address: true });
  const link = screen.getByRole("link", { name: "bank.example" });
  expect(link.getAttribute("href")).toBe("https://bank.example");
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.getAttribute("rel")).toBe("noopener noreferrer");
});

test("an address that isn't web, like an app's, stays text; long text keeps its lines; copying can be left out", () => {
  draw({ label: "Address", value: "android://app", address: true, copy: false });
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.queryByRole("button", { name: "Copy Address" })).toBeNull();
  cleanup();
  draw({ label: "Note", value: "one\ntwo", multiline: true });
  expect(screen.getByText(/one/).getAttribute("data-multiline")).toBe("");
});
