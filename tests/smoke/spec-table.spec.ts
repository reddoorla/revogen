import { test, expect } from "@playwright/test";
import { siteFontReady } from "./site-font";

/**
 * The product spec tables (ProductSpecTable.svelte). Their columns had fixed
 * widths, so between 768px and 1280px the sizes ran into the next column: at
 * 768px, 53 of 283 cells were wider than their column and 25 sat on the text
 * beside them (#149). No text may leave its own cell, and no table its box.
 */
const PAGES = [
  "/surgical-grafts/allografts",
  "/surgical-grafts/sports-medicine",
  "/wound-care",
  "/ocular",
];

test.describe.configure({ timeout: 90_000 });

for (const width of [390, 768, 900, 1024, 1280, 1440]) {
  test(`spec tables keep every cell's text in its column at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of PAGES) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await siteFontReady(page);
      const { cells, tables, faults } = await page.evaluate(() => {
        const faults: string[] = [];
        const tables = [...document.querySelectorAll<HTMLElement>('[role="table"]')];
        let cells = 0;
        for (const table of tables) {
          if (table.scrollWidth > table.clientWidth + 1)
            faults.push(`table is ${table.scrollWidth - table.clientWidth}px wider than its box`);
          for (const cell of table.querySelectorAll('[role="cell"], [role="columnheader"]')) {
            if (!cell.textContent?.trim()) continue;
            cells += 1;
            const text = document.createRange();
            text.selectNodeContents(cell);
            const over = text.getBoundingClientRect().right - cell.getBoundingClientRect().right;
            if (over > 1) faults.push(`"${cell.textContent.trim()}" is ${Math.round(over)}px over`);
            // RBA2001FD-S broken at its hyphen reads as RBA2001FD, another product.
            const last = cell === cell.parentElement?.lastElementChild;
            const lines = new Set([...text.getClientRects()].map((r) => Math.round(r.top))).size;
            if (last && cell.role === "cell" && lines > 1)
              faults.push(`part number "${cell.textContent.trim()}" is on ${lines} lines`);
          }
        }
        return { cells, tables: tables.length, faults };
      });
      expect(tables, `spec tables on ${path}`).toBeGreaterThan(0);
      expect(cells, `filled cells on ${path}`).toBeGreaterThan(0);
      expect(faults, `${path} at ${width}px`).toEqual([]);
    }
  });
}
