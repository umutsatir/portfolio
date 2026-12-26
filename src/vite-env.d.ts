/// <reference types="vite/client" />

declare module "*.mdx" {
  import type { ComponentType } from "react";
  export const frontmatter: Record<string, unknown>;
  const Component: ComponentType<{ components?: Record<string, ComponentType<never>> }>;
  export default Component;
}

declare module "*/blog-tools.js";

/** Whether public/cv.pdf exists (defined in vite.config.ts). */
declare const __HAS_CV__: boolean;
