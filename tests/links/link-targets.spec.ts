import { test, expect } from "@playwright/test";
import { isPdfUrl, linkTargetAttrs } from "../../src/lib/links";
import * as fixtures from "./fixtures";

const NEW_WINDOW = { target: "_blank", rel: "noopener noreferrer" };

const expected: Record<keyof typeof fixtures, { target?: string; rel?: string }> = {
  mediaPdf: NEW_WINDOW,
  mediaPdfNoExtension: NEW_WINDOW,
  mediaDocx: {},
  internalPdf: NEW_WINDOW,
  webPdfWithQuery: NEW_WINDOW,
  dropboxPdf: NEW_WINDOW,
  nonPdf: {},
  internalPage: {},
  editorBlankNonPdf: NEW_WINDOW,
};

// Rich text also keeps the client's default `rel` on a link that leaves the site.
const richTextRel: Record<keyof typeof fixtures, string | null> = {
  mediaPdf: NEW_WINDOW.rel,
  mediaPdfNoExtension: NEW_WINDOW.rel,
  mediaDocx: "noreferrer",
  internalPdf: NEW_WINDOW.rel,
  webPdfWithQuery: NEW_WINDOW.rel,
  dropboxPdf: NEW_WINDOW.rel,
  nonPdf: "noreferrer",
  internalPage: null,
  editorBlankNonPdf: NEW_WINDOW.rel,
};

test.describe("linkTargetAttrs", () => {
  for (const [name, field] of Object.entries(fixtures)) {
    test(name, () => {
      const href = "url" in field ? field.url : undefined;
      expect(linkTargetAttrs(href, field)).toEqual(expected[name as keyof typeof fixtures]);
    });
  }

  test("an href alone is enough for a PDF", () => {
    expect(linkTargetAttrs("https://www.dropbox.com/scl/fi/abc/Brochure.pdf?rlkey=x&dl=0")).toEqual(
      NEW_WINDOW,
    );
    expect(linkTargetAttrs("/about")).toEqual({});
  });

  test("an explicit target wins", () => {
    expect(linkTargetAttrs("https://example.com/a.pdf", undefined, "_self")).toEqual({
      target: "_self",
    });
  });

  test("isPdfUrl reads the path, not the query", () => {
    expect(isPdfUrl("https://example.com/download?file=a.pdf")).toBe(false);
    expect(isPdfUrl("/brochures/a.pdf")).toBe(true);
    expect(isPdfUrl("")).toBe(false);
  });
});

test.describe("rendered links on /dev/link-fixtures", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dev/link-fixtures");
  });

  for (const [name, field] of Object.entries(fixtures)) {
    const want = expected[name as keyof typeof fixtures];
    const text = "text" in field ? String(field.text) : name;

    test(`button: ${name}`, async ({ page }) => {
      const link = page.getByTestId("buttons").locator(`[data-case="${name}"] a`);
      await expect(link).toHaveCount(1);
      expect(await link.getAttribute("target")).toBe(want.target ?? null);
      expect(await link.getAttribute("rel")).toBe(want.rel ?? null);
    });

    test(`hub document: ${name}`, async ({ page }) => {
      const link = page.getByTestId("hub").locator(`[data-case="${name}"] a`);
      await expect(link).toHaveCount(1);
      expect(await link.getAttribute("href")).toBe("url" in field ? field.url : null);
      expect(await link.getAttribute("target")).toBe(want.target ?? null);
      expect(await link.getAttribute("rel")).toBe(want.rel ?? null);
    });

    test(`rich text: ${name}`, async ({ page }) => {
      const link = page.getByTestId("rich-text").getByRole("link", { name: text, exact: true });
      await expect(link).toHaveCount(1);
      expect(await link.getAttribute("target")).toBe(want.target ?? null);
      expect(await link.getAttribute("rel")).toBe(richTextRel[name as keyof typeof fixtures]);
    });

    test(`rich text image: ${name}`, async ({ page }) => {
      const link = page.getByTestId("rich-text-images").locator("a", {
        has: page.locator(`img[alt="${name}"]`),
      });
      await expect(link).toHaveCount(1);
      expect(await link.getAttribute("href")).toBe("url" in field ? field.url : "");
      expect(await link.getAttribute("target")).toBe(want.target ?? null);
      expect(await link.getAttribute("rel")).toBe(richTextRel[name as keyof typeof fixtures]);
    });
  }

  test("a rich-text image with no link is just the image", async ({ page }) => {
    const image = page.getByTestId("rich-text-images").getByAltText("unlinked");
    await expect(image).toHaveCount(1);
    await expect(page.locator("a", { has: image })).toHaveCount(0);
  });

  test("a rich-text link to a deleted document keeps an empty href", async ({ page }) => {
    const link = page.getByTestId("rich-text").locator("a", { hasText: "Deleted page" });
    await expect(link).toHaveAttribute("href", "");
  });

  test("a PDF button does not start the page transition", async ({ page, context }) => {
    const overlay = page.locator("div.fixed.z-50.bg-light-blue");
    // Until the page hydrates, a click is a plain link and proves nothing.
    await expect(page.locator("html[data-hydrated]")).toBeAttached({ timeout: 20_000 });
    await context.route("**/*.pdf*", (route) => route.fulfill({ status: 200, body: "a PDF" }));

    for (const name of ["mediaPdf", "internalPdf"]) {
      const popup = context.waitForEvent("page");
      await page.getByTestId("buttons").locator(`[data-case="${name}"] a`).click();
      await (await popup).close();
      // DelayedLink navigates 400ms after the click; look once that has passed.
      await page.waitForTimeout(600);
      await expect(overlay, name).toHaveCount(0);
      expect(new URL(page.url()).pathname, name).toBe("/dev/link-fixtures");
    }

    // The control: a link that does start the transition shows this same overlay.
    await page.getByTestId("buttons").locator('[data-case="internalPage"] a').click();
    await expect(overlay).toHaveCount(1);
  });
});
