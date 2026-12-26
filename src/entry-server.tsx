/**
 * Build-time prerender (scripts/prerender.mjs): renders the site and blog pages to HTML so the first
 * response already has the text and headings, for crawlers that don't run JavaScript.
 * The tree mirrors main.tsx (StrictMode > Suspense > page) so the browser can hydrate it.
 */
import { StrictMode, Suspense, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import Home from "./pages/Home";
import CaseStudy, { cases, findCase } from "./pages/CaseStudy";
import { BlogRoutes } from "./blog/BlogApp";
import { posts } from "./blog/posts";
import { takePseudoCss } from "./lib/ui";

/** Returns the page HTML and the hover/active CSS its P() calls generated. */
const shell = (page: ReactNode) => {
  takePseudoCss();
  const html = renderToString(
    <StrictMode>
      <Suspense fallback={null}>{page}</Suspense>
    </StrictMode>,
  );
  return { html, css: takePseudoCss() };
};

export const renderHome = () => shell(<Home />);

export const caseSlugs = cases.map((p) => p.slug);
export const renderCase = (slug: string) => shell(<CaseStudy p={findCase(slug)!} />);

export const renderBlog = (path: string) =>
  shell(
    <StaticRouter location={path}>
      <BlogRoutes />
    </StaticRouter>,
  );

export const blogPaths = ["/", ...posts.map((p) => `/${p.slug}`)];
