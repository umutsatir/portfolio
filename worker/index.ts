/**
 * Cloudflare Worker for umutsatir.dev + blog.umutsatir.dev.
 * Runs before static assets for every request (run_worker_first in wrangler.jsonc) so that:
 *  - http:// and www. are redirected to the one canonical origin,
 *  - only real pages answer 200 (the SPA fallback would otherwise serve index.html with 200 for
 *    any path, which Google reports as duplicates / soft 404s); everything else is a real 404,
 *  - every real page gets its <title>, description, canonical, Open Graph/Twitter tags and JSON-LD
 *    in the HTML itself, so crawlers and link previews see them without running JS.
 * The real pages and their metadata are dist/seo.json, generated at build time (shared/seo.ts).
 * The /api handlers are the same Web-standard (Request) => Response functions used in dev.
 */
import * as sign from "../api/sign.js";
import * as signatures from "../api/signatures.js";
import { headTags, type Page } from "../shared/seo.js";

type Handler = (request: Request) => Promise<Response>;
const API: Record<string, Partial<Record<string, Handler>>> = { sign, signatures };

const ROOT = "umutsatir.dev";
const BLOG = `blog.${ROOT}`;

interface Env {
  ASSETS: Fetcher;
}

let pages: Promise<Record<string, Page>> | undefined;

/** Real pages by canonical URL (cached per isolate; a deploy starts new isolates). */
function knownPages(env: Env, origin: string): Promise<Record<string, Page>> {
  pages ??= env.ASSETS.fetch(new Request(`${origin}/seo.json`))
    .then((r) => (r.ok ? (r.json() as Promise<Record<string, Page>>) : {}))
    .catch(() => {
      pages = undefined;
      return {};
    });
  return pages;
}

const redirect = (to: string, status = 301) => new Response(null, { status, headers: { Location: to } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";

    // One origin per site: https, no www.
    if (!local && (url.protocol === "http:" || url.hostname.startsWith("www."))) {
      return redirect(`https://${url.hostname.replace(/^www\./, "")}${url.pathname}${url.search}`);
    }

    // umutsatir.dev/blog/... -> blog.umutsatir.dev/...
    if (url.hostname === ROOT && /^\/blog(\/|$)/.test(url.pathname)) {
      return redirect(`https://${BLOG}${url.pathname.slice(5) || "/"}${url.search}`, 308);
    }

    const m = /^\/api\/([a-z0-9-]+)$/.exec(url.pathname);
    if (m) {
      const mod = API[m[1]];
      if (!mod) return new Response("not found", { status: 404 });
      const handler = mod[request.method];
      if (!handler) return new Response("method not allowed", { status: 405 });
      return handler(request);
    }

    const res = await env.ASSETS.fetch(request);
    if (!(res.headers.get("content-type") ?? "").includes("text/html")) return res;

    // An HTML response: either a real page or the SPA fallback for an unknown path.
    if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
      return redirect(`${url.origin}${url.pathname.replace(/\/+$/, "")}${url.search}`);
    }
    const canonical = `https://${url.hostname}${url.pathname}`;
    const page = (await knownPages(env, url.origin))[canonical];
    if (local && !page) return res;

    if (!page) {
      const notFound = new Response(res.body, { status: 404, headers: res.headers });
      notFound.headers.set("X-Robots-Tag", "noindex");
      return notFound;
    }
    return new HTMLRewriter()
      .on("title", {
        element(el) {
          el.setInnerContent(page.title);
        },
      })
      .on('meta[name="description"]', {
        element(el) {
          el.remove();
        },
      })
      .on("head", {
        element(head) {
          head.append(headTags(canonical, page), { html: true });
        },
      })
      .transform(res);
  },
} satisfies ExportedHandler<Env>;
