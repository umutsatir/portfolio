import { StrictMode, Suspense, lazy } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { IS_BLOG } from "./lib/config";
import { initPressFx } from "./lib/pressFx";
import "./styles.css";

initPressFx();

// Two apps, one bundle graph: the blog (blog.<domain>, or /blog in dev) and the site.
// Each is its own lazy chunk so the site never ships the blog's posts.
const App = lazy(() => (IS_BLOG ? import("./blog/BlogApp") : import("./pages/Home")));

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
