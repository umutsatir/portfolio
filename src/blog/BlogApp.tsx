import { BrowserRouter, Route, Routes } from "react-router-dom";
import { BLOG_BASENAME } from "../lib/config";
import BlogList from "./BlogList";
import BlogPost from "./BlogPost";

/** The blog's routes, without a router: the browser wraps them in BrowserRouter, the prerender in StaticRouter. */
export function BlogRoutes() {
  return (
    <Routes>
      <Route path="/" element={<BlogList />} />
      <Route path="/:slug" element={<BlogPost />} />
      <Route path="*" element={<BlogList />} />
    </Routes>
  );
}

export default function BlogApp() {
  return (
    <BrowserRouter basename={BLOG_BASENAME}>
      <BlogRoutes />
    </BrowserRouter>
  );
}
