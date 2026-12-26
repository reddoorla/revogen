import { test, expect } from "@playwright/test";

// The home cards when an editor fills them (P1-120, #161), from
// /dev/home-cards-fixture: seven rows, of which three are half filled and one
// is a fourth good card. The live page fills its cards in Prismic, and tests/copy
// pins their lines. No test renders the code's own fallback cards.

test.beforeEach(async ({ page }) => {
  await page.route("https://images.prismic.io/**", (route) => route.abort());
  await page.goto("/dev/home-cards-fixture");
  await expect(page.locator("html[data-hydrated]")).toBeAttached({ timeout: 20_000 });
});

test("the first three complete cards show, in order", async ({ page }) => {
  await expect(page.locator("section h4")).toHaveText(["First Card", "Second Card", "Third Card"]);
  const hrefs = await page
    .locator("section[data-slice-type='home_page_anim'] a")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  expect(hrefs).toEqual([1, 2, 3].map((n) => `https://example.com/${n}`));
});

test("a card's image is described by its own alt, or else the card's title", async ({ page }) => {
  const alts = await page
    .locator("section[data-slice-type='home_page_anim'] img")
    .evaluateAll((images) => images.map((img) => img.getAttribute("alt")));
  // Each card's picture, then its hover picture, which is decoration.
  expect(alts).toEqual(["a graft", "", "second card", "", "third card", ""]);
});

test("each card has the line, background and style of its position", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const cards = page.locator("section[data-slice-type='home_page_anim'] a");
  for (const [i, line] of ["First line", "Second line", "Third line"].entries()) {
    await cards.nth(i).hover();
    await expect(cards.locator("p")).toHaveText([line]);
    await expect(cards.nth(i).locator("p")).toHaveCount(1);
    await expect(page.locator(`div:has(> .option-${i + 1}-layer1)`)).toHaveClass(/opacity-100/);
    await expect(cards.nth(i).locator("img").first()).toHaveClass(
      i === 0 ? /\bease-out\b/ : /\bease-fast-slow\b/,
    );
  }
});
