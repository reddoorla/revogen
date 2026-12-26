import type { Page } from "@playwright/test";

/**
 * Wait until the site's own font has loaded. Its stylesheet arrives after the
 * page (app.html loads it with `media="print"`), so `document.fonts.ready`
 * alone can settle first, and a width measured then is a narrower fallback's.
 */
export async function siteFontReady(page: Page) {
  await page.waitForFunction(
    () => [...document.fonts].some((f) => /citrine/i.test(f.family) && f.status === "loaded"),
    undefined,
    { timeout: 30_000 },
  );
  await page.evaluate(() => document.fonts.ready);
}
