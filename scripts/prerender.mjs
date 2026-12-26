/**
 * Runs after `vite build` + `vite build --ssr`: puts the rendered HTML of each page into #root.
 *   dist/index.html            site home (umutsatir.dev/)
 *   dist/work/<slug>.html      case studies (umutsatir.dev/work/<slug>)
 *   dist/_blog/index.html      blog list (blog.umutsatir.dev/)
 *   dist/_blog/<slug>.html     blog posts (blog.umutsatir.dev/<slug>)
 * The worker serves the _blog files for the blog host and 404s them anywhere else.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const { renderHome, renderCase, caseSlugs, renderBlog, blogPaths } = await import(pathToFileURL("dist-ssr/entry-server.js").href);

const template = readFileSync("dist/index.html", "utf8");
const ROOT = '<div id="root"></div>';
if (!template.includes(ROOT)) throw new Error(`prerender: ${ROOT} not found in dist/index.html`);
const page = ({ html, css }, attrs = "") =>
  template
    // Function replacers: page text may contain `$`, which a replacement string would treat as a pattern.
    .replace("<html", () => `<html${attrs}`)
    // Hover/active rules the page's P() calls produce, so they work before hydration too.
    .replace("</head>", () => `<style data-pseudo-ssr>${css}</style></head>`)
    .replace(ROOT, () => `<div id="root">${html}</div>`);

writeFileSync("dist/index.html", page(renderHome()));

mkdirSync("dist/work", { recursive: true });
for (const slug of caseSlugs) writeFileSync(`dist/work/${slug}.html`, page(renderCase(slug)));

rmSync("dist/_blog", { recursive: true, force: true });
mkdirSync("dist/_blog");
for (const path of blogPaths) {
  const file = path === "/" ? "dist/_blog/index.html" : `dist/_blog${path}.html`;
  // data-app=blog is also set by the inline script; having it in the markup avoids a flash before it runs.
  // The worker replaces the title on real pages; this one is what the blog's 404s keep.
  const html = page(renderBlog(path), ' data-app="blog"').replace(/<title>[^<]*<\/title>/, "<title>Blog · Umut Satır</title>");
  writeFileSync(file, html);
}
console.log(`prerendered: /, ${caseSlugs.length} case studies and ${blogPaths.length} blog page(s)`);
