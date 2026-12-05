"use client";

import { ArrowUpDown, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { activeFilterCount, hasAnyFilter, type UrlState } from "@/lib/shop-url";
import { BottomSheet } from "./bottom-sheet";
import { CategoryPills, ToggleFilters } from "./filter-controls";
import { SORT_LABELS, SORT_OPTIONS } from "./sort-options";
import { useShopNavigation } from "./use-shop-navigation";

/** Below 640px: two big buttons that open bottom sheets for the filters and the sort order. */
export function MobileFilters({ query, categories }: { query: UrlState; categories: readonly string[] }) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const { go } = useShopNavigation(query);
  const count = activeFilterCount(query);

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" className="h-11 gap-2 text-base" aria-haspopup="dialog" onClick={() => setFiltersOpen(true)}>
          <SlidersHorizontal aria-hidden="true" />
          Filters
          {count > 0 && <Badge aria-label={`${count} active`}>{count}</Badge>}
        </Button>
        <Button variant="outline" className="h-11 gap-2 text-base" aria-haspopup="dialog" onClick={() => setSortOpen(true)}>
          <ArrowUpDown aria-hidden="true" />
          Sort
        </Button>
      </div>

      <BottomSheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        title="Filters"
        description="Choose a category and show only organic or in-season produce."
        footer={
          <>
            <Button
              variant="outline"
              className="h-11 flex-1 text-base"
              disabled={!hasAnyFilter(query)}
              onClick={() => go({ q: undefined, category: undefined, organic: undefined, inSeason: undefined })}
            >
              Clear all
            </Button>
            <Button className="h-11 flex-1 text-base" onClick={() => setFiltersOpen(false)}>
              Show produce
            </Button>
          </>
        }
      >
        <section aria-labelledby="filters-category" className="mt-2">
          <h3 id="filters-category" className="mb-3 font-medium">
            Category
          </h3>
          <CategoryPills query={query} categories={categories} size="lg" />
        </section>
        <section aria-labelledby="filters-toggles" className="mt-6">
          <h3 id="filters-toggles" className="mb-3 font-medium">
            Show only
          </h3>
          <ToggleFilters query={query} size="lg" />
        </section>
      </BottomSheet>

      <BottomSheet
        open={sortOpen}
        onOpenChange={setSortOpen}
        title="Sort"
        description="Choose how the produce is ordered."
      >
        <fieldset className="mt-1">
          <legend className="sr-only">Sort by</legend>
          {SORT_OPTIONS.map((option) => (
            <label
              key={option}
              className="hover:bg-muted has-[:focus-visible]:ring-ring/50 flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 has-[:focus-visible]:ring-3"
            >
              <input
                type="radio"
                name="sort"
                value={option}
                checked={query.sort === option}
                onChange={() => {
                  go({ sort: option });
                  setSortOpen(false);
                }}
                className="accent-primary size-5"
              />
              <span className="text-base">{SORT_LABELS[option]}</span>
            </label>
          ))}
        </fieldset>
      </BottomSheet>
    </>
  );
}
