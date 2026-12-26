// Every absolute URL a prerendered file carries must be the production origin.
// Kit 3 prerenders with the placeholder origin "http://sveltekit-prerender"
// (paths.origin is deliberately unset: sveltekit.config.js says why), so any
// absolute URL built from page.url or a load's `url` at prerender time ships
// the placeholder. This site builds its absolute URLs from $lib/site's
// SITE_URL, which is safe; the hazard is a later read of `url` that skips it.
// Beachfront's three review rounds (beachfront-dentistry#90) showed a source
// scan never lists every spelling of that read, so this checks the output: it
// builds the site exactly as Netlify does, with URL set, and fails on any built
// file that still names the placeholder. Copied from beachfront-dentistry's
// scripts/prerender-origin.mjs (reddoor-maintenance P1-53).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

export const PLACEHOLDER = "http://sveltekit-prerender";
// The bare host, so an encoded (`http%3A%2F%2Fsveltekit-prerender`), host-only
// or protocol-relative form of the placeholder is caught too. A clean build
// names it nowhere outside `_app/immutable`.
const NEEDLE = "sveltekit-prerender";
const PRODUCTION = "https://revogen.com";
// The production host over plain http: an origin assembled from
// page.url.protocol keeps the placeholder's "http:" and names the right host,
// so the needle above never sees it; percent-encoded too, as in a share link
// (review of #108).
const INSECURE = /http(?::|%3A)(?:\/\/|%2F%2F)(?:www\.)?revogen\.com(?![\w-]|\.\w)/i;
// The production origin as a whole origin (not a prefix of another host), for
// the control's count. A regex, not `includes`: CodeQL reads a URL literal in
// `includes` as a host check (js/incomplete-url-substring-sanitization).
const CARRIES_PRODUCTION = /https:\/\/revogen\.com(?![\w.-])/;

/** @param {string} dir @param {string[]} [out] @returns {string[]} */
export function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// A prerendered page that tells crawlers to stay away. Each value of a robots
// (or googlebot) meta tag, whichever order its attributes come in. The
// hostname is the placeholder's at prerender time, so a "noindex unless this is
// revogen.com" branch puts it on every page, and no output names a hostname (#109).
const ROBOTS_META = /<meta\b(?=[^>]*\bname\s*=\s*["']?(?:robots|googlebot)\b)[^>]*>/gi;
const CONTENT = /\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i;

/** @param {string} html */
export function hasNoindex(html) {
  return (html.match(ROBOTS_META) ?? []).some((tag) => {
    const [, double, single, bare] = tag.match(CONTENT) ?? [];
    // Whole directives, so `max-image-preview:none` is not read as `none`.
    return (double ?? single ?? bare ?? "")
      .split(",")
      .some((d) => ["noindex", "none"].includes(d.trim().toLowerCase()));
  });
}

/**
 * How many pages a sitemap lists; 0 when the file is missing.
 * @param {string} root
 */
export function sitemapEntries(root) {
  const file = join(root, "sitemap.xml");
  if (!existsSync(file)) return 0;
  return (readFileSync(file, "utf8").match(/<loc>/g) ?? []).length;
}

/**
 * Built files that name the placeholder, how many name production, and which
 * pages carry noindex. `staticDir` is copied into the build as it is, so its
 * files are checked but not counted: they are there even when nothing rendered.
 * @param {string} root
 * @param {string} [staticDir]
 */
export function scan(root, staticDir = "static") {
  const files = walk(root).filter((f) => !/[\\/]_app[\\/]immutable[\\/]/.test(f));
  /** @type {string[]} */
  const offenders = [];
  /** @type {string[]} */
  const noindex = [];
  let production = 0;
  const rendered = files.filter((f) => !existsSync(join(staticDir, relative(root, f)))).length;
  for (const file of files) {
    // Every file, whatever its extension (a prerendered endpoint can be named
    // anything); a NUL byte marks a binary (image, font), which cannot carry it.
    const bytes = readFileSync(file);
    if (bytes.includes(0)) continue;
    const text = bytes.toString("utf8");
    if (text.includes(NEEDLE) || INSECURE.test(text)) offenders.push(relative(root, file));
    if (CARRIES_PRODUCTION.test(text)) production++;
    if (file.endsWith(".html") && hasNoindex(text)) noindex.push(relative(root, file));
  }
  return { files: files.length, rendered, offenders, noindex, production };
}

/**
 * What is wrong with a scanned build, or null.
 * @param {ReturnType<typeof scan>} result
 * @param {number} sitemapUrls its sitemap's page count
 */
export function verdict({ rendered, offenders, noindex, production }, sitemapUrls) {
  // Offenders first: on this site the sitemap is one of only two files that
  // carry the production origin, so a sitemap built from `url` also trips the
  // controls below, whose message would hide the real defect.
  if (offenders.length > 0) {
    return (
      `${offenders.length} built file(s) carry ${PLACEHOLDER}, ` +
      `kit 3's prerender placeholder, or http://revogen.com, instead of ${PRODUCTION}. Build absolute ` +
      `URLs from $lib/site's SITE_URL, never from page.url or a load's url:\n  ` +
      offenders.join("\n  ")
    );
  }
  if (noindex.length > 0) {
    return (
      `${noindex.length} prerendered page(s) carry a noindex robots tag, which would take ` +
      `them out of search. A hostname test runs against ${PLACEHOLDER} at build time:\n  ` +
      noindex.join("\n  ")
    );
  }
  // The instrument's controls: a build that emitted nothing, or that never
  // took the production URL, would pass the checks above vacuously. Files copied
  // from static/ do not count. Measured 2026-12-26: 28 rendered files,
  // 2 files carrying the production origin (sitemap.xml and robots.txt; the
  // pages carry no absolute URL at all) and 11 pages in the sitemap.
  if (rendered < 20) {
    return `expected a full build; saw only ${rendered} rendered files outside _app/immutable`;
  }
  if (sitemapUrls === 0) {
    return "the sitemap is missing or lists no pages, so the build got no documents from Prismic";
  }
  if (production < 2) {
    return `expected at least 2 files carrying ${PRODUCTION}; saw ${production}`;
  }
  return null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  /** @type {NodeJS.ProcessEnv} */
  const env = { ...process.env, URL: PRODUCTION };
  delete env.VITEST;
  const built = spawnSync("pnpm", ["exec", "vite", "build"], {
    env,
    stdio: "inherit",
  });
  if (built.status !== 0) process.exit(built.status ?? 1);
  const result = scan("build");
  const problem = verdict(result, sitemapEntries("build"));
  if (problem) {
    console.error(`prerender-origin: ${problem}`);
    process.exit(1);
  }
  console.log(
    `prerender-origin: ${result.files} built files (${result.rendered} rendered), ` +
      `${result.production} carry ${PRODUCTION}, none the placeholder, none noindex`,
  );
}
