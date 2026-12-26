import { test, expect } from "@playwright/test";
import { siteFontReady } from "./site-font";

/**
 * No visible text may leave the screen on a small phone. The page clips
 * sideways overflow, so a word that is too long is cut off with no scrollbar to
 * show it: "Opportunities" in the 48px page title lost its end below 375px
 * (#120). The pages come from the sitemap, so a new page is covered too.
 */
test.describe.configure({ timeout: 90_000 });

for (const width of [320, 360, 390]) {
  test(`no text leaves the screen at ${width}px`, async ({ page, request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    expect(paths, "sitemap pages").toContain("/distribution-opportunities");

    await page.setViewportSize({ width, height: 844 });
    for (const path of paths) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await siteFontReady(page);
      const { read, cut } = await page.evaluate(() => {
        const cut: string[] = [];
        let read = 0;
        const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (nodes.nextNode()) {
          const node = nodes.currentNode;
          const text = node.textContent?.trim();
          if (!text) continue;
          if (
            !node.parentElement?.checkVisibility({
              opacityProperty: true,
              visibilityProperty: true,
            })
          )
            continue;
          read += 1;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const box of range.getClientRects()) {
            if (box.width > 1 && (box.left < -1 || box.right > innerWidth + 1)) {
              cut.push(
                `"${text.slice(0, 60)}" spans ${Math.round(box.left)} to ${Math.round(box.right)}`,
              );
              break;
            }
          }
        }
        return { read, cut };
      });
      expect(read, `visible text on ${path}`).toBeGreaterThan(0);
      expect(cut, `${path} at ${width}px`).toEqual([]);
    }
  });
}
