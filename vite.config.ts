import { existsSync, readFileSync, readdirSync } from "node:fs";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { buildPages } from "./shared/seo.ts";
import { projects } from "./src/data/work.ts";
import mdx from "@mdx-js/rollup";
import rehypeShiki from "@shikijs/rehype";
import remarkFrontmatter from "remark-frontmatter";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";

/** Serves the Vercel-style functions in /api during `vite dev` (production uses Vercel Functions). */
function apiDev(): Plugin {
  return {
    name: "api-dev",
    configureServer(server) {
      Object.assign(process.env, loadEnv("development", process.cwd(), ""));
      server.middlewares.use(async (req, res, next) => {
        const m = /^\/api\/([a-z0-9-]+)(?:\?.*)?$/.exec(req.url ?? "");
        if (!m) return next();
        try {
          const mod = await server.ssrLoadModule(`/api/${m[1]}.ts`);
          const handler = mod[req.method ?? "GET"] as ((r: Request) => Promise<Response>) | undefined;
          if (!handler) {
            res.statusCode = 405;
            return res.end();
          }
          const chunks: Buffer[] = [];
          for await (const c of req) chunks.push(c as Buffer);
          const body = chunks.length ? Buffer.concat(chunks) : undefined;
          const request = new Request(`http://${req.headers.host}${req.url}`, {
            method: req.method,
            headers: req.headers as Record<string, string>,
            body: req.method === "GET" || req.method === "HEAD" ? undefined : body,
          });
          const response = await handler(request);
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (e) {
          server.config.logger.error(String(e));
          res.statusCode = 500;
          res.end("api error");
        }
      });
    },
  };
}

/** One frontmatter field (`key: value` or `key: "value"`) from an .mdx file. */
function field(src: string, key: string): string | undefined {
  const fm = /^---\n([\s\S]*?)\n---/.exec(src)?.[1] ?? "";
  const v = new RegExp(`^${key}:\\s*(.*)$`, "m").exec(fm)?.[1].trim();
  return v?.replace(/^(["'])(.*)\1$/, "$2") || undefined;
}

/** `draft: true` in the frontmatter. */
function isDraft(src: string): boolean {
  return field(src, "draft") === "true";
}

/**
 * Drafts (`draft: true`) show up in `vite dev` only. In a build their file is replaced by an empty MDX stub, so the
 * text never ends up in the shipped JavaScript either; src/blog/posts.ts then drops the stub from every list.
 */
function hideDrafts(): Plugin {
  return {
    name: "hide-drafts",
    apply: "build",
    enforce: "pre",
    load(id) {
      const path = id.split("?")[0];
      if (!path.endsWith(".mdx") || !path.includes("/content/posts/")) return null;
      if (!isDraft(readFileSync(path, "utf8"))) return null;
      return "---\ndraft: true\n---\n";
    },
  };
}

/**
 * Emits dist/seo.json (title, description, Open Graph, JSON-LD per real page) from shared/seo.ts plus one
 * entry per case study (src/data/work.ts) and per src/content/posts/*.mdx. The Cloudflare worker serves only these URLs with 200, injects their
 * <head> tags, and builds each host's robots.txt and sitemap.xml from it; any other path gets a 404.
 */
function seo(): Plugin {
  return {
    name: "seo",
    apply: "build",
    generateBundle() {
      const dir = "src/content/posts";
      const posts = readdirSync(dir)
        .filter((f) => f.endsWith(".mdx"))
        .map((f) => ({ f, src: readFileSync(`${dir}/${f}`, "utf8") }))
        .filter(({ src }) => !isDraft(src))
        .map(({ f, src }) => {
          return {
            slug: f.slice(0, -4),
            title: field(src, "title") ?? f.slice(0, -4),
            description: field(src, "excerpt") ?? field(src, "tldr") ?? "",
            date: field(src, "date")?.slice(0, 10),
          };
        });
      const cases = projects.filter((p) => p.hasCase).map((p) => ({ slug: p.slug, title: p.title, description: p.short, github: p.hasCode ? p.github : undefined }));
      this.emitFile({ type: "asset", fileName: "seo.json", source: JSON.stringify(buildPages(posts, cases)) });
    },
  };
}

type MdNode = { type: string; value?: string; children?: MdNode[] };

/**
 * Remark plugin: computes the reading time and adds it to the post's frontmatter as `mins`, so posts never
 * set it by hand. Prose counts in full, code blocks at half weight (people read code slower per word but skim
 * a lot of it), at 200 words per minute, minimum 1.
 */
function remarkReadingTime() {
  return (tree: MdNode) => {
    let words = 0;
    let yaml: MdNode | undefined;
    const walk = (n: MdNode) => {
      if (n.type === "yaml") yaml = n;
      else if (n.type === "text" || n.type === "inlineCode") words += (n.value ?? "").split(/\s+/).filter(Boolean).length;
      else if (n.type === "code") words += (n.value ?? "").split(/\s+/).filter(Boolean).length / 2;
      n.children?.forEach(walk);
    };
    walk(tree);
    const mins = Math.max(1, Math.ceil(words / 200));
    if (yaml) yaml.value = `${yaml.value ?? ""}\nmins: ${mins}`;
  };
}

export default defineConfig({
  // The CV buttons only render when the file is there (src/data/site.ts).
  define: { __HAS_CV__: JSON.stringify(existsSync("public/cv.pdf")) },
  // Besides VITE_*, expose WALLETCONNECT_* to the browser: the WalletConnect project id is public by design.
  envPrefix: ["VITE_", "WALLETCONNECT_"],
  plugins: [
    apiDev(),
    hideDrafts(),
    seo(),
    {
      enforce: "pre",
      ...mdx({
        remarkPlugins: [remarkFrontmatter, remarkReadingTime, [remarkMdxFrontmatter, { name: "frontmatter" }]],
        // Code blocks are highlighted at build time from the fence language (```solidity). Noir has no bundled grammar; it reads like Rust.
        rehypePlugins: [[rehypeShiki, { theme: "tokyo-night", langAlias: { noir: "rust" }, addLanguageClass: true, fallbackLanguage: "text" }]],
        providerImportSource: undefined,
      }),
    },
    react({ include: /\.(jsx|js|mdx|tsx|ts)$/ }),
  ],
});
