import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { shopHref } from "@/lib/shop-url";
import { cn } from "@/lib/utils";
import type { ProductListQuery, SortOption } from "@/lib/validators/product";

const SORT_LABELS: Record<SortOption, string> = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  rating: "Top rated",
  newest: "Newest",
};

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        buttonVariants({ variant: active ? "default" : "outline", size: "sm" }),
        "rounded-full",
      )}
    >
      {children}
    </Link>
  );
}

export function ShopFilters({ query, categories }: { query: ProductListQuery; categories: string[] }) {
  const base = { q: query.q, category: query.category, sort: query.sort, organic: query.organic, inSeason: query.inSeason, page: 1 };
  return (
    <div className="space-y-4">
      {/* Plain GET form: works without JavaScript and keeps filters in the URL. */}
      <form action="/shop" role="search" className="flex max-w-md gap-2">
        {query.category && <input type="hidden" name="category" value={query.category} />}
        {query.sort !== "featured" && <input type="hidden" name="sort" value={query.sort} />}
        {query.organic && <input type="hidden" name="organic" value="true" />}
        {query.inSeason && <input type="hidden" name="inSeason" value="true" />}
        <Input type="search" name="q" defaultValue={query.q} placeholder="Search produce" aria-label="Search produce" />
        <Button type="submit">Search</Button>
      </form>

      <nav aria-label="Categories" className="flex flex-wrap gap-2">
        <Chip href={shopHref(base, { category: undefined })} active={!query.category}>
          All
        </Chip>
        {categories.map((c) => (
          <Chip key={c} href={shopHref(base, { category: c })} active={query.category === c}>
            {c}
          </Chip>
        ))}
      </nav>

      <nav aria-label="Produce filters" className="flex flex-wrap gap-2">
        <Chip href={shopHref(base, { organic: query.organic ? undefined : "true" })} active={!!query.organic}>
          Organic
        </Chip>
        <Chip href={shopHref(base, { inSeason: query.inSeason ? undefined : "true" })} active={!!query.inSeason}>
          In season
        </Chip>
      </nav>

      <nav aria-label="Sort" className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span>Sort:</span>
        {(Object.keys(SORT_LABELS) as SortOption[]).map((s) => (
          <Link
            key={s}
            href={shopHref(base, { sort: s })}
            aria-current={query.sort === s ? "true" : undefined}
            className={cn("hover:text-foreground", query.sort === s && "text-foreground font-medium underline underline-offset-4")}
          >
            {SORT_LABELS[s]}
          </Link>
        ))}
      </nav>
    </div>
  );
}
