import { createServer, type ViteDevServer } from "vite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * A Vite server that only transforms modules, so a test can call a route's real
 * `load` with a stand-in for Prismic. It keeps its own cache directory: the
 * suite's dev server runs from the same project at the same time.
 */
export async function startModuleServer() {
  const cacheDir = mkdtempSync(join(tmpdir(), "revogen-server-tests-"));
  const vite: ViteDevServer = await createServer({
    cacheDir,
    logLevel: "error",
    appType: "custom",
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  });
  return {
    load: <T>(path: string) => vite.ssrLoadModule(path) as Promise<T>,
    close: async () => {
      await vite.close();
      rmSync(cacheDir, { recursive: true, force: true });
    },
  };
}

type Answer = { status: number; body: unknown };

const REPOSITORY: Answer = {
  status: 200,
  body: { refs: [{ id: "master", ref: "ref", label: "Master", isMasterRef: true }] },
};

/** A `fetch` that answers a document search with `search`, and the repository call before it. */
export function prismicFetch(search: Answer | Error, repository = REPOSITORY): typeof fetch {
  const json = ({ status, body }: Answer) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    });
  return async (input) => {
    const url = String(input instanceof Request ? input.url : input);
    if (!url.includes("/documents/search")) return json(repository);
    if (search instanceof Error) throw search;
    return json(search);
  };
}

/** A search answer holding these documents. */
export const found = (...results: unknown[]): Answer => ({
  status: 200,
  body: {
    page: 1,
    results_per_page: 100,
    results_size: results.length,
    total_results_size: results.length,
    total_pages: 1,
    next_page: null,
    prev_page: null,
    results,
  },
});

/** Cookies of an ordinary visitor: no preview session. */
export const noCookies = { get: () => undefined, getAll: () => [] };
