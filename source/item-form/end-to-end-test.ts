import { expect, test } from "@playwright/test";
import { findButtonTextWraps } from "@sharadox/test-web-library/button-text-wrap-check";
import { openPiece, overflowOf } from "../test-fixture/visual-harness/look-check";

for (const [name, size] of [
  ["320 px", { width: 320, height: 640 }],
  ["a phone turned sideways", { width: 640, height: 320 }],
] as const)
  test(`a login's form fits ${name}, Check for Leaks with the password's other buttons`, async ({ page }) => {
    await page.setViewportSize(size);
    await openPiece(page, "item-form");
    await expect(page.getByRole("button", { name: "Check for Leaks" })).toBeVisible();
    expect(await overflowOf(page)).toBeLessThanOrEqual(0);
    await expect.poll(() => page.locator("body").evaluate(findButtonTextWraps)).toEqual([]);
    await expect(page).toHaveScreenshot(`item-form-${size.width}.png`, { fullPage: true });
  });
