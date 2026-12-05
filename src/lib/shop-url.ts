import type { ProductListQuery } from "@/lib/validators/product";

export type UrlState = Pick<ProductListQuery, "q" | "category" | "sort" | "page" | "organic" | "inSeason">;

/** Builds a /shop URL, omitting defaults so URLs stay short and canonical. */
export function shopHref(state: UrlState, overrides: Partial<UrlState> = {}): string {
  const next = { ...state, ...overrides };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("category", next.category);
  if (next.organic) params.set("organic", "true");
  if (next.inSeason) params.set("inSeason", "true");
  if (next.sort && next.sort !== "featured") params.set("sort", next.sort);
  if (next.page && next.page > 1) params.set("page", String(next.page));
  const qs = params.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

/** True when a search, a category or either toggle is applied. Sorting is a preference, not a filter. */
export function hasAnyFilter(state: UrlState): boolean {
  return Boolean(state.q || state.category || state.organic || state.inSeason);
}

/** The filters counted on the mobile "Filters" badge: the category and the two toggles. */
export function activeFilterCount(state: UrlState): number {
  return [state.category, state.organic, state.inSeason].filter(Boolean).length;
}

/** Removes every filter and the search, back to page 1. The chosen sort order is kept. */
export function clearAllHref(state: UrlState): string {
  return shopHref(state, { q: undefined, category: undefined, organic: undefined, inSeason: undefined, page: 1 });
}

export type AppliedFilter = {
  id: "category" | "organic" | "inSeason" | "q";
  label: string;
  /** Overrides that remove just this filter. */
  clear: Partial<UrlState>;
};

const MAX_CHIP_SEARCH = 24;

/** What is currently applied, for the removable chips. Empty when nothing is. */
export function appliedFilters(state: UrlState): AppliedFilter[] {
  const out: AppliedFilter[] = [];
  if (state.category) out.push({ id: "category", label: state.category, clear: { category: undefined } });
  if (state.organic) out.push({ id: "organic", label: "Organic", clear: { organic: undefined } });
  if (state.inSeason) out.push({ id: "inSeason", label: "In season", clear: { inSeason: undefined } });
  if (state.q) {
    const text = state.q.length > MAX_CHIP_SEARCH ? `${state.q.slice(0, MAX_CHIP_SEARCH - 1)}…` : state.q;
    out.push({ id: "q", label: `Search: ${text}`, clear: { q: undefined } });
  }
  return out;
}
