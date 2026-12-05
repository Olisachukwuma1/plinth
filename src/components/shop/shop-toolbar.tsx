import { hasAnyFilter, type UrlState } from "@/lib/shop-url";
import { AppliedChips } from "./applied-chips";
import { ClearAllLink } from "./clear-all-link";
import { CategoryPills, ToggleFilters } from "./filter-controls";
import { MobileFilters } from "./mobile-filters";
import { SearchBox } from "./search-box";
import { SortMenu } from "./sort-menu";

/**
 * The controls that stay under the navbar once the page scrolls.
 * 640px and up: a search and sort row, a divider, then a row of category pills and toggles.
 * Below 640px: a Filters button and a Sort button (the search sits above, in the page header).
 * Only the pieces that need the browser are client components. The URL holds all the state.
 */
export function ShopToolbar({ query, categories }: { query: UrlState; categories: readonly string[] }) {
  return (
    <div className="bg-background/90 supports-[backdrop-filter]:bg-background/80 sticky top-(--navbar-height) z-40 border-b backdrop-blur">
      <div className="mx-auto max-w-(--container-max) px-(--space-gutter)">
        <div className="hidden sm:block">
          <div className="flex items-center gap-4 py-4">
            <SearchBox key={query.q ?? ""} query={query} className="flex-1" />
            <SortMenu query={query} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t py-4">
            <CategoryPills query={query} categories={categories} />
            <span aria-hidden="true" className="bg-border h-6 w-px" />
            <ToggleFilters query={query} />
            {hasAnyFilter(query) && <ClearAllLink query={query} className="ml-auto" />}
          </div>
        </div>

        <div className="py-3 sm:hidden">
          <MobileFilters query={query} categories={categories} />
          <AppliedChips query={query} />
        </div>
      </div>
    </div>
  );
}
