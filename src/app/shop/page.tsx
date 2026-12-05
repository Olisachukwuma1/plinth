import type { Metadata } from "next";
import { Pagination } from "@/components/shop/pagination";
import { ClearAllLink } from "@/components/shop/clear-all-link";
import { ProductGrid } from "@/components/shop/product-grid";
import { SearchBox } from "@/components/shop/search-box";
import { ShopToolbar } from "@/components/shop/shop-toolbar";
import { CATEGORIES } from "@/lib/categories";
import { listProducts } from "@/lib/products";
import { SITE_NAME } from "@/lib/site";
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
    description: `Browse ${category ? category.toLowerCase() : "fresh produce"} on ${SITE_NAME}, a demo produce marketplace.`,
    alternates: { canonical: "/shop" },
    // Filtered and search views are not worth indexing separately.
    robots: q ? { index: false } : undefined,
  };
}

/** Announced to screen readers only. There is deliberately no visible count on the page. */
function resultsStatus(total: number, page: number, totalPages: number): string {
  if (total === 0) return "No produce matches these filters.";
  const results = `${total} ${total === 1 ? "result" : "results"}`;
  return totalPages > 1 ? `${results}, page ${page} of ${totalPages}.` : `${results}.`;
}

export default async function ShopPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await parseQuery(searchParams);
  const result = await listProducts(query);

  return (
    <>
      <section className="mx-auto max-w-(--container-max) px-(--space-gutter) pt-12 pb-6">
        <h1 className="text-3xl font-semibold">Fresh produce</h1>
        <p className="text-muted-foreground mt-2">Posted by our team, harvested close to the day you order.</p>
        {/* On small screens the search sits here, full width. From 640px it lives in the sticky toolbar. */}
        <SearchBox key={query.q ?? ""} query={query} className="mt-4 sm:hidden" />
      </section>

      <ShopToolbar query={query} categories={CATEGORIES} />

      <section className="mx-auto max-w-(--container-max) px-(--space-gutter) pt-6 pb-12">
        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {resultsStatus(result.total, result.page, result.totalPages)}
        </p>

        {result.items.length > 0 ? (
          <ProductGrid products={result.items} />
        ) : (
          <div className="py-16 text-center">
            <p className="font-medium">No produce matches these filters</p>
            <ClearAllLink query={query} variant="outline" className="mt-4" />
          </div>
        )}
        <Pagination query={query} totalPages={result.totalPages} />
      </section>
    </>
  );
}
