import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Private, transactional or non-content routes stay out of search results.
        disallow: ["/admin", "/account", "/api/", "/checkout", "/login", "/register"],
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
