import { StrictMode, Suspense, lazy } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { IS_BLOG } from "./lib/config";
import { initPressFx } from "./lib/pressFx";
import "./styles.css";

initPressFx();

// One bundle graph, three lazy chunks: the blog (blog.<domain>, or /blog in dev), the case studies
// (/work/<slug>) and the one-page site. Links between them are normal page loads.
const caseSlug = /^\/work\/([a-z0-9-]+)\/?$/.exec(location.pathname)?.[1];
const App = lazy(async () => {
  if (IS_BLOG) return import("./blog/BlogApp");
  if (caseSlug) {
    const { default: CaseStudy, findCase } = await import("./pages/CaseStudy");
    const p = findCase(caseSlug);
    if (p) return { default: () => <CaseStudy p={p} /> };
  }
  return import("./pages/Home");
});

const app = (
  <StrictMode>
    <Suspense fallback={null}>
      <App />
    </Suspense>
  </StrictMode>
);

// Production HTML is prerendered (scripts/prerender.mjs): hydrate it. In dev #root is empty.
const root = document.getElementById("root")!;
if (root.firstElementChild) hydrateRoot(root, app);
else createRoot(root).render(app);
