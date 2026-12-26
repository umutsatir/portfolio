/**
 * Search/social metadata for every real page. Built into dist/seo.json + dist/sitemap.xml at build time
 * (see the `seo` plugin in vite.config.ts); the Cloudflare worker reads seo.json to answer 200 + inject
 * <title>, description, canonical, Open Graph and JSON-LD for these URLs, and 404 for everything else.
 */

import { EMAIL } from "./contact.js";

export const SITE = "https://umutsatir.dev";
export const BLOG = "https://blog.umutsatir.dev";
export const NAME = "Umut Satır";
export const ROLE = "Blockchain & Fullstack Engineer";
// ?v= changes the URL when the image changes, so LinkedIn, X and Google fetch it again instead of using their cache.
export const OG_IMAGE = `${SITE}/og.png?v=2`;
/** Square image for Google's result thumbnail (Google crops og.png's 1200x630 to a square). No personal photo on purpose. */
export const PROFILE_IMAGE = `${SITE}/profile.jpg?v=2`;
export const X_HANDLE = "@umut_satir";

/** Profiles that are you. Google uses these to tie search results for your name together. */
export const SAME_AS = [
  "https://github.com/umutsatir",
  "https://x.com/umut_satir",
  "https://t.me/umutsatir",
  "https://www.linkedin.com/in/umutsatir",
];

export type PostMeta = { slug: string; title: string; description: string; date?: string };

export type CaseMeta = { slug: string; title: string; description: string; github?: string };

export type Page = {
  title: string;
  description: string;
  type: "profile" | "website" | "article";
  /** Kept reachable (200) but out of the index and the sitemap. */
  noindex?: boolean;
  published?: string;
  /** Link preview image (1200x630). Default: OG_IMAGE. */
  image?: { url: string; alt: string };
  jsonLd: object;
};

const person = {
  "@type": "Person",
  "@id": `${SITE}/#person`,
  name: NAME,
  alternateName: ["Umut Satir", "umutsatir"],
  url: `${SITE}/`,
  image: PROFILE_IMAGE,
  email: `mailto:${EMAIL}`,
  jobTitle: ROLE,
  description: "Blockchain and fullstack engineer building smart contracts, zero-knowledge circuits and backends.",
  worksFor: { "@type": "Organization", name: "node101", url: "https://node101.io" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Gebze Technical University", sameAs: "https://www.gtu.edu.tr" },
  homeLocation: { "@type": "Place", name: "Istanbul, Türkiye" },
  nationality: "Turkish",
  knowsLanguage: ["tr", "en"],
  knowsAbout: ["Blockchain", "Smart contracts", "Solidity", "Zero-knowledge proofs", "Noir", "Ethereum", "TypeScript", "Node.js", "Backend engineering"],
  award: "ETHIstanbul 2025, 1st place in the RISE Chain track (Cryptle)",
  sameAs: SAME_AS,
};

export function buildPages(posts: PostMeta[], cases: CaseMeta[] = []): Record<string, Page> {
  const pages: Record<string, Page> = {
    [`${SITE}/`]: {
      title: `${NAME} · ${ROLE}`,
      description:
        "Umut Satır is a blockchain & fullstack engineer in Istanbul, building smart contracts, ZK circuits and backends at node101. RISE Chain track winner at ETHIstanbul 2025.",
      type: "profile",
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: NAME, publisher: { "@id": `${SITE}/#person` } },
          { "@type": "ProfilePage", "@id": `${SITE}/#profile`, url: `${SITE}/`, name: `${NAME} · ${ROLE}`, isPartOf: { "@id": `${SITE}/#website` }, mainEntity: { "@id": `${SITE}/#person` },
            primaryImageOfPage: { "@type": "ImageObject", url: PROFILE_IMAGE, width: 1200, height: 1200 } },
          person,
        ],
      },
    },
    [`${BLOG}/`]: {
      title: `Blog · ${NAME}`,
      description: "Notes by Umut Satır on smart contracts, zero-knowledge proofs, Noir and backend engineering.",
      type: "website",
      // An empty list page is thin content: keep it out of the index until there is something to read.
      noindex: posts.length === 0,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "Blog",
        url: `${BLOG}/`,
        name: `Blog · ${NAME}`,
        author: { "@type": "Person", name: NAME, url: `${SITE}/` },
      },
    },
  };
  for (const c of cases) {
    const url = `${SITE}/work/${c.slug}`;
    const image = `${SITE}/og/${c.slug}.png`;
    pages[url] = {
      title: `${c.title} case study · ${NAME}`,
      description: c.description,
      type: "article",
      image: { url: image, alt: `${c.title}, a project by ${NAME}` },
      jsonLd: {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: NAME, item: `${SITE}/` },
              { "@type": "ListItem", position: 2, name: c.title, item: url },
            ],
          },
          {
            "@type": c.github ? "SoftwareSourceCode" : "CreativeWork",
            name: c.title,
            description: c.description,
            url,
            mainEntityOfPage: url,
            image,
            ...(c.github && { codeRepository: c.github }),
            author: { "@type": "Person", "@id": `${SITE}/#person`, name: NAME, url: `${SITE}/` },
          },
        ],
      },
    };
  }
  for (const p of posts) {
    const url = `${BLOG}/${p.slug}`;
    pages[url] = {
      title: `${p.title} · ${NAME}`,
      description: p.description,
      type: "article",
      published: p.date,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: p.title,
        description: p.description,
        url,
        mainEntityOfPage: url,
        image: OG_IMAGE,
        ...(p.date && { datePublished: p.date, dateModified: p.date }),
        author: { "@type": "Person", name: NAME, url: `${SITE}/` },
      },
    };
  }
  return pages;
}

/** Sitemap for one host: its indexable pages. */
export function sitemapXml(pages: Record<string, Page>, host: string): string {
  const urls = Object.entries(pages)
    .filter(([loc, p]) => !p.noindex && new URL(loc).hostname === host)
    .map(([loc, p]) => `  <url><loc>${loc}</loc>${p.published ? `<lastmod>${p.published}</lastmod>` : ""}</url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** robots.txt for one host, pointing at that host's own sitemap. */
export const robotsTxt = (host: string) => `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://${host}/sitemap.xml\n`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The <head> tags for one page (title is set separately). */
export function headTags(url: string, p: Page): string {
  const image = p.image ?? { url: OG_IMAGE, alt: `${NAME}, ${ROLE}` };
  const tags = [
    `<meta name="description" content="${esc(p.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    p.noindex ? `<meta name="robots" content="noindex, follow" />` : "",
    `<meta property="og:type" content="${p.type}" />`,
    `<meta property="og:site_name" content="${NAME}" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${esc(p.title)}" />`,
    `<meta property="og:description" content="${esc(p.description)}" />`,
    `<meta property="og:image" content="${image.url}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(image.alt)}" />`,
    p.type === "profile" ? `<meta property="profile:first_name" content="Umut" /><meta property="profile:last_name" content="Satır" />` : "",
    p.published ? `<meta property="article:published_time" content="${p.published}" />` : "",
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:site" content="${X_HANDLE}" />`,
    `<meta name="twitter:creator" content="${X_HANDLE}" />`,
    `<meta name="twitter:title" content="${esc(p.title)}" />`,
    `<meta name="twitter:description" content="${esc(p.description)}" />`,
    `<meta name="twitter:image" content="${image.url}" />`,
    `<script type="application/ld+json">${JSON.stringify(p.jsonLd).replace(/</g, "\\u003c")}</script>`,
  ];
  return tags.filter(Boolean).join("\n    ");
}
