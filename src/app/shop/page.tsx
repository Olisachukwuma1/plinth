import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Pagination } from "@/components/shop/pagination";
import { ProductGrid } from "@/components/shop/product-grid";
import { ShopFilters } from "@/components/shop/shop-filters";
import { getCategories, listProducts } from "@/lib/products";
import { cn } from "@/lib/utils";
import { productListQuerySchema, type ProductListQuery } from "@/lib/validators/product";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Pages are lenient: invalid params fall back to defaults. The API returns 400 instead. */
async function parseQuery(searchParams: SearchParams): Promise<ProductListQuery> {
  const raw = Object.fromEntries(
    Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  );
  const parsed = productListQuerySchema.safeParse(raw);
  return parsed.success ? parsed.data : productListQuerySchema.parse({});
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { category, q } = await parseQuery(searchParams);
  const title = category ?? (q ? `Search: ${q}` : "Shop");
  return {
    title,
    description: `Browse ${category ? category.toLowerCase() : "desk objects"} at Plinth, a demo store.`,
    alternates: { canonical: "/shop" },
    // Filtered and search views are not worth indexing separately.
    robots: q ? { index: false } : undefined,
  };
}

export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await parseQuery(searchParams);
  const [result, categories] = await Promise.all([listProducts(query), getCategories()]);

  return (
    <section className="mx-auto max-w-(--container-max) px-(--space-gutter) py-12">
      <h1 className="text-3xl font-semibold">Shop</h1>
      <p className="text-muted-foreground mt-2">
        {result.total} {result.total === 1 ? "product" : "products"}
      </p>

      <div className="mt-6">
        <ShopFilters query={query} categories={categories} />
      </div>

      <div className="mt-8">
        {result.items.length > 0 ? (
          <ProductGrid products={result.items} />
        ) : (
          <div className="py-16 text-center">
            <p className="font-medium">No products found.</p>
            <Link href="/shop" className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>
              Clear filters
            </Link>
          </div>
        )}
        <Pagination query={query} totalPages={result.totalPages} />
      </div>
    </section>
  );
}
