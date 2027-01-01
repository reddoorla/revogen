import { test, expect, type Page } from "@playwright/test";

/**
 * The video in a TwoCol media box fills the box, cropped at the sides. Vimeo's
 * player letterboxes a 16:9 video inside any other shape, and the box's still
 * then shows as strips above and below it. `/ocular` is the only page with a
 * TwoCol video, so losing it there fails this test by name.
 *
 * Every shape the `image_aspect` field offers is tried on that one box.
 */
const ASPECTS = ["1 / 1", "4 / 3", "16 / 9", "3 / 4", "9 / 16"];
const WIDTHS = [1280, 900, 390];
const VIDEO = '[data-slice-type="two_col"] iframe[src*="player.vimeo.com"]';

// A cold dev server compiles for well over the default 30s (contact-form-e2e.spec.ts).
test.describe.configure({ timeout: 90_000 });

/** How far the player falls short of its box on each side (0 or less = covered). */
async function measure(page: Page, aspect?: string) {
  return page.locator(VIDEO).evaluate((frame, ratio) => {
    const box = frame.parentElement as HTMLElement;
    if (ratio) box.style.aspectRatio = ratio;
    const b = box.getBoundingClientRect();
    const f = frame.getBoundingClientRect();
    return {
      boxHeight: b.height,
      uncovered: Math.max(f.left - b.left, b.right - f.right, f.top - b.top, b.bottom - f.bottom),
      offCentre: Math.abs((f.left + f.right) / 2 - (b.left + b.right) / 2),
      ratio: f.width / f.height,
      clipped: getComputedStyle(box).overflowX === "clip",
    };
  }, aspect);
}

for (const width of WIDTHS) {
  test(`the /ocular video covers its box at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/ocular", { waitUntil: "load" });
    await expect(async () => {
      await page.keyboard.press("Shift");
      await expect(page.locator(VIDEO)).toHaveCount(1, { timeout: 3000 });
    }).toPass({ timeout: 30_000 });

    for (const aspect of [undefined, ...ASPECTS]) {
      const m = await measure(page, aspect);
      const at = `box ${aspect ?? "as published"}`;
      expect(m.boxHeight, at).toBeGreaterThan(100);
      expect(m.ratio, `${at}: the player keeps the video's 16:9`).toBeCloseTo(16 / 9, 1);
      expect(m.uncovered, `${at}: px left uncovered`).toBeLessThan(1);
      expect(m.offCentre, `${at}: cropped evenly`).toBeLessThan(1);
      expect(m.clipped, `${at}: the overflow is clipped`).toBe(true);
    }
  });
}
