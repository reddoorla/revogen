import { test, expect } from "@playwright/test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { hasNoindex, scan, sitemapEntries, verdict } from "../../scripts/prerender-origin.mjs";

// The checks `pnpm test:prerender-origin` makes on a build, on small made-up
// builds, so each failure is seen to be reported as itself (#109).

let root: string;
test.beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "prerender-origin-"));
});
test.afterEach(() => rmSync(root, { recursive: true, force: true }));

function write(files: Record<string, string>) {
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  }
}

/** A build that passes: 25 pages, a sitemap, and one file copied from static/. */
function writeGoodBuild(over: Record<string, string> = {}) {
  const pages = Object.fromEntries(
    Array.from({ length: 25 }, (_, i) => [`build/p${i}.html`, "<h1>page</h1>"]),
  );
  write({
    ...pages,
    "static/robots.txt": "Sitemap: https://revogen.com/sitemap.xml",
    "build/robots.txt": "Sitemap: https://revogen.com/sitemap.xml",
    "build/sitemap.xml": "<urlset><url><loc>https://revogen.com/about</loc></url></urlset>",
    ...over,
  });
}

const check = () =>
  verdict(scan(join(root, "build"), join(root, "static")), sitemapEntries(join(root, "build")));

test("a full build passes", () => {
  writeGoodBuild();
  expect(check()).toBeNull();
});

test("a noindex page fails and is named", () => {
  writeGoodBuild({ "build/p3.html": '<meta name="robots" content="noindex">' });
  expect(check()).toMatch(/noindex[\s\S]*p3\.html/);
});

test("an empty sitemap is reported as one", () => {
  writeGoodBuild({ "build/sitemap.xml": "<urlset></urlset>" });
  expect(check()).toContain("sitemap is missing or lists no pages");
});

test("files copied from static/ do not make up a full build", () => {
  write({
    "build/sitemap.xml": "<urlset><loc>https://revogen.com/about</loc></urlset>",
    "build/index.html": "<h1>page</h1>",
  });
  for (let i = 0; i < 40; i++) write({ [`static/f${i}.txt`]: "x", [`build/f${i}.txt`]: "x" });
  expect(check()).toContain("saw only 2 rendered files");
});

test("the placeholder origin is still reported first", () => {
  writeGoodBuild({ "build/sitemap.xml": "<loc>http://sveltekit-prerender/about</loc>" });
  expect(check()).toMatch(/kit 3's prerender placeholder[\s\S]*sitemap\.xml/);
});

test("hasNoindex reads robots tags only, by whole directive", () => {
  for (const html of [
    '<meta name="robots" content="noindex">',
    "<meta content='nofollow, NOINDEX' name='robots'/>",
    "<meta name=googlebot content=none>",
  ])
    expect(hasNoindex(html), html).toBe(true);
  for (const html of [
    '<meta name="robots" content="index, max-image-preview:none">',
    '<meta name="description" content="noindex">',
    "<p>noindex</p>",
  ])
    expect(hasNoindex(html), html).toBe(false);
});
