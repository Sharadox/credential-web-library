import { createHash } from "node:crypto";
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

test("Check for Leaks sends only the hash's first 5 characters, padded, with no cookie or referrer, and shows the answer", async ({
  page,
}) => {
  // The fixture's login password, hashed here as the browser does, and a padded range holding its suffix.
  const hash = createHash("sha1").update("final-check-password").digest("hex").toUpperCase();
  const requests: { url: string; method: string; headers: Record<string, string> }[] = [];
  await page.route("https://api.pwnedpasswords.com/**", async (route) => {
    const request = route.request();
    requests.push({ url: request.url(), method: request.method(), headers: await request.allHeaders() });
    await route.fulfill({
      status: 200,
      headers: { "access-control-allow-origin": "*", "content-type": "text/plain" },
      body: `003CD215739D7C1B2218670D26F81408237:2\r\n${hash.slice(5)}:7\r\n204DFFEA49BD84BA1AB85300F0A51F2B411:0`,
    });
  });
  await page.setViewportSize({ width: 320, height: 640 });
  await openPiece(page, "item-panel");
  expect(requests).toHaveLength(0);
  await page.getByRole("button", { name: "Check for Leaks" }).click();
  await expect(page.getByRole("status").filter({ hasText: "leaks" })).toHaveText("Found in 7 leaks: change it.");
  const sent = requests.filter((request) => request.method === "GET");
  expect(sent).toHaveLength(1);
  expect(sent[0]!.url).toBe(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`);
  expect(sent[0]!.headers["add-padding"]).toBe("true");
  expect(sent[0]!.headers.cookie).toBeUndefined();
  expect(sent[0]!.headers.referer).toBeUndefined();
  expect(JSON.stringify(sent)).not.toContain(hash.slice(5));
  expect(JSON.stringify(sent)).not.toContain("final-check-password");
  await expect.poll(() => page.locator("body").evaluate(findButtonTextWraps)).toEqual([]);
  await expect(page.getByRole("status").filter({ hasText: "leaks" })).toBeVisible();
  await page.getByRole("button", { name: "Check for Leaks" }).scrollIntoViewIfNeeded();
  await expect(page).toHaveScreenshot("item-panel-leak-found-320.png");
});

test("a refused answer shows that it couldn't check, never that the password is safe", async ({ page }) => {
  await page.route("https://api.pwnedpasswords.com/**", (route) =>
    route.fulfill({ status: 503, headers: { "access-control-allow-origin": "*" }, body: "" }),
  );
  await openPiece(page, "item-panel");
  await page.getByRole("button", { name: "Check for Leaks" }).click();
  await expect(page.getByText("Couldn't check. Try again in a moment.")).toBeVisible();
  await expect(page.getByText("Not found in known leaks.")).toHaveCount(0);
});
