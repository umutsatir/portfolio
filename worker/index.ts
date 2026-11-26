/**
 * Cloudflare Worker for umutsatir.dev + blog.umutsatir.dev.
 * Static files come from ./dist (ASSETS binding, SPA fallback); this script only runs for
 * /api/* and /blog* (see run_worker_first in wrangler.jsonc).
 * The /api handlers are the same Web-standard (Request) => Response functions used in dev.
 */
import * as sign from "../api/sign.js";
import * as signatures from "../api/signatures.js";

type Handler = (request: Request) => Promise<Response>;
const API: Record<string, Partial<Record<string, Handler>>> = { sign, signatures };

interface Env {
  ASSETS: Fetcher;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // umutsatir.dev/blog/... -> blog.umutsatir.dev/...
    if (url.hostname === "umutsatir.dev" && /^\/blog(\/|$)/.test(url.pathname)) {
      return Response.redirect(`https://blog.umutsatir.dev${url.pathname.slice(5) || "/"}${url.search}`, 308);
    }

    const m = /^\/api\/([a-z0-9-]+)$/.exec(url.pathname);
    if (m) {
      const mod = API[m[1]];
      if (!mod) return new Response("not found", { status: 404 });
      const handler = mod[request.method];
      if (!handler) return new Response("method not allowed", { status: 405 });
      return handler(request);
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
