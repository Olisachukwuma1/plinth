import type { MetadataRoute } from "next";
import { connectDB } from "@/lib/db";
import { siteUrl } from "@/lib/site-url";
import { Product } from "@/models/product";

// Built per request so the build never needs a database, and new listings appear at once.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/about`, changeFrequency: "yearly", priority: 0.3 },
  ];

  try {
    await connectDB();
    const products = await Product.find().select("slug updatedAt").lean<{ slug: string; updatedAt?: Date }[]>();
    return [
      ...pages,
      ...products.map((p) => ({
        url: `${base}/product/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
    ];
  } catch (err) {
    // If the database is down, still serve the static pages instead of failing.
    console.error("Sitemap: could not load products:", err instanceof Error ? err.message : "unknown");
    return pages;
  }
}
