import type { ProductListQuery } from "@/lib/validators/product";

type UrlState = Pick<ProductListQuery, "q" | "category" | "sort" | "page" | "organic" | "inSeason">;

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
