import { SORT_OPTIONS, type SortOption } from "@/lib/validators/product";

export const SORT_LABELS: Record<SortOption, string> = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  rating: "Top rated",
  newest: "Newest",
};

export { SORT_OPTIONS };
export type { SortOption };
