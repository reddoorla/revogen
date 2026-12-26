import { test, expect } from "@playwright/test";
import * as prismic from "@prismicio/client";
import { loadSettings } from "../../src/lib/settings";
import { found, noCookies, prismicFetch, startModuleServer } from "./load-server-module";

// The server loaders against a stand-in for Prismic, for the answers the live
// repository cannot be made to give (#160, #177, #178). They need no browser.

type Load = (event: unknown) => Promise<Record<string, unknown>>;

let server: Awaited<ReturnType<typeof startModuleServer>>;
test.beforeAll(async () => {
  server = await startModuleServer();
});
test.afterAll(() => server?.close());

/** What `load` threw; fails when it returned. */
async function thrown(run: Promise<unknown>): Promise<{ status?: number; name?: string }> {
  return run.then(
    () => {
      throw new Error("load returned instead of throwing");
    },
    (e) => e,
  );
}

// Prismic's own answer to /surgical-grafts/a%5C, 2026-12-26.
const unparsable = {
  status: 400,
  body: {
    type: "api_parsing_error",
    message: "']' expected but '[' found on line:1 col:2 in query",
    pos: { line: 1, column: 2, id: 0, location: "query" },
  },
};

test.describe("surgical-grafts loader", () => {
  const loadGraft = async (uid: string, fetch: typeof globalThis.fetch) => {
    const { load } = await server.load<{ load: Load }>(
      "/src/routes/[[preview=preview]]/surgical-grafts/[uid]/+page.server.ts",
    );
    return load({
      params: { uid },
      fetch,
      cookies: noCookies,
      parent: async () => ({ settings: null }),
    });
  };

  test("returns the page Prismic has", async () => {
    const doc = { type: "surgical_grafts", uid: "allografts", data: { meta_image: {} } };
    const data = await loadGraft("allografts", prismicFetch(found(doc)));
    expect(data.page).toMatchObject({ uid: "allografts" });
  });

  test("a uid Prismic has no document for is a 404", async () => {
    expect(await thrown(loadGraft("nope", prismicFetch(found())))).toMatchObject({ status: 404 });
  });

  test("a uid that breaks the query is a 404", async () => {
    const e = await thrown(loadGraft("a\\", prismicFetch(unparsable)));
    expect(e).toMatchObject({ status: 404 });
  });

  // SvelteKit answers 500 for anything thrown that is not its own HttpError or
  // Redirect, both of which carry a `status`.
  for (const [name, fetch] of [
    ["Prismic answers 500", prismicFetch({ status: 500, body: { message: "Internal error" } })],
    ["Prismic refuses access", prismicFetch({ status: 401, body: { message: "Access denied" } })],
    ["Prismic refuses an ordinary uid's query", prismicFetch(unparsable)],
    ["the repository is missing", prismicFetch(found(), { status: 404, body: {} })],
    ["Prismic cannot be reached", prismicFetch(new TypeError("fetch failed"))],
  ] as const) {
    test(`stays a 500 when ${name}`, async () => {
      const e = await thrown(loadGraft("allografts", fetch));
      expect(e).toBeInstanceOf(Error);
      expect(e.status).toBeUndefined();
    });
  }
});

test.describe("loadSettings", () => {
  const client = (answer: () => Promise<unknown>) =>
    ({ getSingle: answer }) as unknown as prismic.Client;
  const down = () => Promise.reject(new Error("Prismic is down"));

  test("returns the document's data", async () => {
    const data = { site_name: "Fixture" };
    expect(
      await loadSettings(
        client(async () => ({ data })),
        true,
      ),
    ).toBe(data);
  });

  test("no settings document is null, building or not", async () => {
    const none = () =>
      Promise.reject(new prismic.NotFoundError("none", "https://x.invalid", undefined));
    expect(await loadSettings(client(none), true)).toBeNull();
    expect(await loadSettings(client(none), false)).toBeNull();
  });

  test("any other failure stops a build", async () => {
    await expect(loadSettings(client(down), true)).rejects.toThrow("Prismic is down");
  });

  test("any other failure is quiet at request time", async () => {
    expect(await loadSettings(client(down), false)).toBeNull();
  });
});

test("the root layout returns the settings document as `settings`", async () => {
  const { load } = await server.load<{ load: Load }>("/src/routes/+layout.server.ts");
  const doc = { type: "settings", data: { site_name: "Fixture" } };
  const data = await load({ cookies: noCookies, fetch: prismicFetch(found(doc)) });
  expect(data).toEqual({ isPreviewSession: false, settings: doc.data });
});

test("the sitemap fails instead of coming out empty when Prismic does", async () => {
  const { GET } = await server.load<{ GET: (event: unknown) => Promise<Response> }>(
    "/src/routes/sitemap.xml/+server.js",
  );
  const doc = { type: "page", uid: "about", last_publication_date: "2026-12-01T00:00:00+0000" };
  const ok = await GET({ fetch: prismicFetch(found(doc)) });
  expect(await ok.text()).toContain("<loc>https://revogen.com/about</loc>");
  await expect(
    GET({ fetch: prismicFetch({ status: 403, body: { error: "Access denied" } }) }),
  ).rejects.toThrow();
});
