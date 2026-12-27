import type { Page } from "@playwright/test";

/** The moment the harness's pieces show, fixed so one-time codes, countdowns and dates match every run. */
export const HARNESS_NOW = new Date("2027-01-05T10:00:10.000Z");

/** Opens a piece's fixture at the fixed moment and waits until it is drawn. */
export async function openPiece(page: Page, piece: string) {
  await page.clock.setFixedTime(HARNESS_NOW);
  await page.goto(`/?piece=${piece}`);
  await page.locator("body[data-ready]").waitFor();
  await page.evaluate(() => document.fonts.ready);
}

/**
 * How far the page reaches past the screen's width (0 or less: nothing sideways), measured against the screen's set
 * width: a phone's browser widens its layout to fit what overflows, so its own width would hide it.
 */
export const overflowOf = async (page: Page) => {
  const width = page.viewportSize()!.width;
  return (await page.evaluate(() => document.documentElement.scrollWidth)) - width;
};
