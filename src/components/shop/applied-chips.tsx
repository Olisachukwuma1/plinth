"use client";

import { X } from "lucide-react";
import { appliedFilters, type UrlState } from "@/lib/shop-url";
import { useShopNavigation } from "./use-shop-navigation";

/** Mobile only: what is applied, as removable chips in a row that scrolls sideways. Nothing when nothing is applied. */
export function AppliedChips({ query }: { query: UrlState }) {
  const { go } = useShopNavigation(query);
  const filters = appliedFilters(query);
  if (filters.length === 0) return null;

  return (
    <ul aria-label="Applied filters" className="-mx-(--space-gutter) mt-3 flex gap-2 overflow-x-auto px-(--space-gutter) pb-1">
      {filters.map((filter) => (
        <li key={filter.id} className="shrink-0">
          <button
            type="button"
            onClick={() => go(filter.clear)}
            aria-label={`Remove filter: ${filter.label}`}
            className="bg-secondary text-secondary-foreground hover:bg-muted focus-visible:ring-ring/50 inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm whitespace-nowrap outline-none focus-visible:ring-3"
          >
            {filter.label}
            <X aria-hidden="true" className="size-3.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}
