import { expect, test } from "@playwright/test";
import { findButtonTextWraps } from "@sharadox/test-web-library/button-text-wrap-check";
import { openPiece, overflowOf } from "../test-fixture/visual-harness/look-check";

test("a member leaves: the sharer renews the vault's key, then adds to it again; a reader waits", async ({ page }) => {
  await openPiece(page, "vault-rotation-notice");
  const sharer = page.getByRole("region", { name: "Sharer" });
  const reader = page.getByRole("region", { name: "Reader" });
  await expect(sharer.getByRole("heading", { name: "Someone Left This Vault" })).toBeVisible();
  await expect(reader.getByRole("heading", { name: "Waiting for a New Key" })).toBeVisible();
  await expect(reader.getByRole("button", { name: "Renew Key" })).toHaveCount(0);
  expect(await overflowOf(page)).toBeLessThanOrEqual(0);
  await expect.poll(() => page.locator("body").evaluate(findButtonTextWraps)).toEqual([]);
  await expect(page).toHaveScreenshot("vault-rotation-notice.png", { fullPage: true });

  // Before its new key, the server refuses the write, and the words say why.
  await sharer.getByRole("button", { name: "Add Item" }).click();
  await expect(page.getByText("This vault needs a new key first.")).toBeVisible();
  await expect(sharer.getByText("0 items")).toBeVisible();

  await sharer.getByRole("button", { name: "Renew Key" }).click();
  await expect(page.getByText("The vault has a new key.")).toBeVisible();
  await expect(sharer.getByRole("heading", { name: "Someone Left This Vault" })).toHaveCount(0);
  await sharer.getByRole("button", { name: "Add Item" }).click();
  await expect(sharer.getByText("1 item", { exact: true })).toBeVisible();
});

for (const [name, size] of [
  ["320 px", { width: 320, height: 640 }],
  ["a phone turned sideways", { width: 640, height: 320 }],
] as const)
  test(`the notices read well at ${name}: nothing sideways, no wrapped button words`, async ({ page }) => {
    await page.setViewportSize(size);
    await openPiece(page, "vault-rotation-notice");
    await expect(page.getByRole("heading", { name: "Someone Left This Vault" })).toBeVisible();
    expect(await overflowOf(page)).toBeLessThanOrEqual(0);
    await expect.poll(() => page.locator("body").evaluate(findButtonTextWraps)).toEqual([]);
  });
