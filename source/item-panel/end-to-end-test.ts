import { expect, test, type Page } from "@playwright/test";
import { findButtonTextWraps } from "@sharadox/test-web-library/button-text-wrap-check";
import { openPiece, overflowOf } from "../test-fixture/visual-harness/look-check";

/** How many lines an element's text takes. */
const linesOf = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((elements) =>
    elements.map((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size;
    }),
  );

/**
 * Each field's room for its value: never squeezed by its buttons below 16rem (256 px), or the whole row on a screen
 * narrower than that (the buttons then go under it). 1 or more passes.
 */
const valueRooms = (page: Page) =>
  page.locator('[role="group"][aria-labelledby]').evaluateAll((rows) =>
    rows.map((row) => {
      const room = row.querySelector('[class*="value"]')!.parentElement!.getBoundingClientRect().width;
      return { label: row.textContent!.slice(0, 30), room: room / Math.min(256, row.getBoundingClientRect().width) };
    }),
  );

for (const [name, size] of [
  ["320 px", { width: 320, height: 640 }],
  ["a phone turned sideways", { width: 640, height: 320 }],
] as const)
  test(`every kind of item reads well at ${name}: no wrapped button words, whole values, whole codes`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await openPiece(page, "item-panel");
    expect(await overflowOf(page)).toBeLessThanOrEqual(0);
    // A button whose words don't fit shows only its icon, its words its name and tip.
    await expect.poll(() => page.locator("body").evaluate(findButtonTextWraps)).toEqual([]);
    await expect(page.getByRole("button", { name: "Copy Web Address 1" })).toBeVisible();
    // The value keeps its room (the buttons go under it when they don't fit beside).
    for (const { label, room } of await valueRooms(page)) expect(room, label).toBeGreaterThanOrEqual(0.99);
    // A short web address stays on one line; the one-time code's two groups and the countdown never split.
    expect(await linesOf(page, 'a[href="https://final-check.example"]')).toEqual([1]);
    expect(await linesOf(page, '[class*="digits"] > span:first-child')).toEqual([1]);
    expect(await linesOf(page, '[role="timer"]')).toEqual([1]);
    await expect(page).toHaveScreenshot(`item-panel-${size.width}.png`, { fullPage: true });
  });

test("every kind of item on the project's screen (a desktop or a phone)", async ({ page }) => {
  await openPiece(page, "item-panel");
  expect(await overflowOf(page)).toBeLessThanOrEqual(0);
  await expect.poll(() => page.locator("body").evaluate(findButtonTextWraps)).toEqual([]);
  await expect(page).toHaveScreenshot("item-panel.png", { fullPage: true });
});
