import type { Metadata } from "next";
import { siteConfig } from "./site";

type PageSeo = {
  title: string;
  description?: string;
  /** Path of the page, e.g. "/learn". Becomes the canonical and og:url. */
  path: string;
  image?: string;
  type?: "website" | "article";
};

/**
 * Metadata for a public page. Next.js replaces (does not merge) `openGraph` and
 * `twitter` set by a page, so every field the site wants is repeated here.
 * `title` is the page part only: the layout adds " · Neo".
 */
export function pageSeo({ title, description, path, image, type = "website" }: PageSeo): Metadata {
  // Without an image the opengraph-image file of the route is used, so the key is left out entirely.
  const images = image ? { images: [image] } : {};
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} · ${siteConfig.name}`,
      description,
      url: path,
      siteName: siteConfig.name,
      locale: "en_US",
      type,
      ...images,
    },
    twitter: { card: "summary_large_image", title: `${title} · ${siteConfig.name}`, description, ...images },
  };
}
