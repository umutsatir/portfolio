import { readFileSync, readdirSync } from "node:fs";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { buildPages, sitemapXml } from "./shared/seo.ts";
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

/**
 * Emits dist/seo.json (title, description, Open Graph, JSON-LD per real page) and dist/sitemap.xml,
 * from shared/seo.ts plus one entry per src/content/posts/*.mdx. The Cloudflare worker serves only these
 * URLs with 200 and injects their <head> tags; any other path gets a 404.
 */
function seo(): Plugin {
  return {
    name: "seo",
    apply: "build",
    generateBundle() {
      const dir = "src/content/posts";
      const posts = readdirSync(dir)
        .filter((f) => f.endsWith(".mdx"))
        .map((f) => {
          const src = readFileSync(`${dir}/${f}`, "utf8");
          return {
            slug: f.slice(0, -4),
            title: field(src, "title") ?? f.slice(0, -4),
            description: field(src, "excerpt") ?? field(src, "tldr") ?? "",
            date: field(src, "date")?.slice(0, 10),
          };
        });
      const pages = buildPages(posts);
      this.emitFile({ type: "asset", fileName: "seo.json", source: JSON.stringify(pages) });
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemapXml(pages) });
    },
  };
}

export default defineConfig({
  // Besides VITE_*, expose WALLETCONNECT_* to the browser: the WalletConnect project id is public by design.
  envPrefix: ["VITE_", "WALLETCONNECT_"],
  plugins: [
    apiDev(),
    seo(),
    {
      enforce: "pre",
      ...mdx({
        remarkPlugins: [remarkFrontmatter, [remarkMdxFrontmatter, { name: "frontmatter" }]],
        // Code blocks are highlighted at build time from the fence language (```solidity). Noir has no bundled grammar; it reads like Rust.
        rehypePlugins: [[rehypeShiki, { theme: "tokyo-night", langAlias: { noir: "rust" }, addLanguageClass: true, fallbackLanguage: "text" }]],
        providerImportSource: undefined,
      }),
    },
    react({ include: /\.(jsx|js|mdx|tsx|ts)$/ }),
  ],
});
