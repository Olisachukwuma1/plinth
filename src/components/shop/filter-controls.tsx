"use client";

import type { UrlState } from "@/lib/shop-url";
import { Pill } from "./pill";
import { useShopNavigation } from "./use-shop-navigation";

type Props = { query: UrlState; size?: "sm" | "lg" };

/** Single select: All plus one pill per category. */
export function CategoryPills({ query, categories, size = "sm" }: Props & { categories: readonly string[] }) {
  const { go } = useShopNavigation(query);
  return (
    <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
      <Pill size={size} pressed={!query.category} onClick={() => go({ category: undefined })}>
        All
      </Pill>
      {categories.map((category) => (
        <Pill key={category} size={size} pressed={query.category === category} onClick={() => go({ category })}>
          {category}
        </Pill>
      ))}
    </div>
  );
}

/** Two independent on/off toggles. A check icon shows when one is on. */
export function ToggleFilters({ query, size = "sm" }: Props) {
  const { go } = useShopNavigation(query);
  return (
    <div role="group" aria-label="Show only" className="flex flex-wrap gap-2">
      <Pill size={size} showCheck pressed={!!query.organic} onClick={() => go({ organic: query.organic ? undefined : "true" })}>
        Organic
      </Pill>
      <Pill size={size} showCheck pressed={!!query.inSeason} onClick={() => go({ inSeason: query.inSeason ? undefined : "true" })}>
        In season
      </Pill>
    </div>
  );
}
