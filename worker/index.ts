/**
 * Cloudflare Worker for umutsatir.dev + blog.umutsatir.dev.
 * Runs before static assets for every request (run_worker_first in wrangler.jsonc) so that:
 *  - old URLs are 301'd to their current path,
 * http:// -> https:// and www. -> bare host happen before the worker, in the Cloudflare zone
 * ("Always Use HTTPS" and the "www to non-www (301)" redirect rule, which covers every www.* host).
 *  - only real pages answer 200 (the SPA fallback would otherwise serve index.html with 200 for
 *    any path, which Google reports as duplicates / soft 404s); everything else is a real 404,
 *  - every real page gets its <title>, description, canonical, Open Graph/Twitter tags and JSON-LD
 *    in the HTML itself, so crawlers and link previews see them without running JS.
 *  - each host gets its own robots.txt and sitemap.xml.
 * The real pages and their metadata are dist/seo.json, generated at build time (shared/seo.ts).
 * HTML is prerendered (scripts/prerender.mjs): dist/index.html is the site, dist/work/* the case studies,
 * dist/_blog/* the blog.
 * The /api handlers are the same Web-standard (Request) => Response functions used in dev.
 */
import * as sign from "../api/sign.js";
import * as signatures from "../api/signatures.js";
import { headTags, robotsTxt, sitemapXml, type Page } from "../shared/seo.js";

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

/**
 * Sections of the one-page home that also have their own path (umutsatir.dev/work etc.). They serve the
 * home page, which scrolls to the section, with the home page as canonical: same content, one index entry.
 */
const SECTION_PATH = /^\/(about|work|experience|contact)$/;

/**
 * Addresses from earlier versions of the site, now home sections:
 * v2 had /about, /contact, /work/<slug>; v1 (Next.js) had /en|tr/about, /projects/<slug>.
 * A slug that has a case study today goes to (or stays on) /work/<slug>, any other one to /work.
 * Also /index.html -> / (the asset handler would answer a temporary 307).
 * Returns the new path, or null when the path is current (or not a legacy one).
 */
function legacyPath(path: string, pages: Record<string, Page>): string | null {
  const p = path.replace(/\/index\.html$/, "/").replace(/^\/(en|tr)(?=\/|$)/, "").replace(/\/+$/, "") || "/";
  const slug = /^\/(?:work|projects)\/([^/]+)$/.exec(p)?.[1];
  if (slug && pages[`https://${ROOT}/work/${slug}`]) return path === `/work/${slug}` ? null : `/work/${slug}`;
  const m = /^\/(about|contact)$/.exec(p) ?? /^\/(work|projects)(?:\/.*)?$/.exec(p);
  const to = m ? `/${m[1] === "projects" ? "work" : m[1]}` : p === "/" ? "/" : null;
  return to === path ? null : to;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";

    // umutsatir.dev/blog/... -> blog.umutsatir.dev/...
    if (url.hostname === ROOT && /^\/blog(\/|$)/.test(url.pathname)) {
      return redirect(`https://${BLOG}${url.pathname.slice(5) || "/"}${url.search}`, 308);
    }

    if (url.hostname === ROOT || local) {
      const to = legacyPath(url.pathname, await knownPages(env, url.origin));
      if (to) return redirect(`${url.origin}${to}`);
    }

    const m = /^\/api\/([a-z0-9-]+)$/.exec(url.pathname);
    if (m) {
      const mod = API[m[1]];
      if (!mod) return new Response("not found", { status: 404 });
      const handler = mod[request.method];
      if (!handler) return new Response("method not allowed", { status: 405 });
      return handler(request);
    }

    if (url.pathname === "/robots.txt") {
      return new Response(robotsTxt(url.hostname), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
    if (url.pathname === "/sitemap.xml") {
      const xml = sitemapXml(await knownPages(env, url.origin), url.hostname);
      return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
    }

    let res = await env.ASSETS.fetch(request);
    if (!(res.headers.get("content-type") ?? "").includes("text/html")) return res;

    // An HTML response: either a real page or the SPA fallback for an unknown path.
    if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
      return redirect(`${url.origin}${url.pathname.replace(/\/+$/, "")}${url.search}`);
    }
    const section = url.hostname === ROOT && SECTION_PATH.test(url.pathname);
    const canonical = `https://${url.hostname}${section ? "/" : url.pathname}`;
    const page = (await knownPages(env, url.origin))[canonical];
    if (local && !page) return res;

    // The blog's prerendered HTML: the post's own file, or the list page (whose router shows the
    // list for unknown paths too) as the body of a 404.
    if (url.hostname === BLOG) {
      const file = page && url.pathname !== "/" ? `/_blog${url.pathname}` : "/_blog/";
      res = await env.ASSETS.fetch(new Request(`${url.origin}${file}`, request));
    }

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
