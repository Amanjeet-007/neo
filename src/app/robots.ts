import type { MetadataRoute } from "next";
import { publicEnv } from "@/config/env";

/** /robots.txt */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/sign-in", "/sign-up", "/learn/me", "/profile", "/premium"] },
    sitemap: new URL("/sitemap.xml", publicEnv.siteUrl).toString(),
  };
}
