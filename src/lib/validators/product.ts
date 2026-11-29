import { z } from "zod";

export const SORT_OPTIONS = ["featured", "price-asc", "price-desc", "rating", "newest"] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

// Treat an empty string (e.g. an empty search box) as "not provided".
const blankToUndefined = (value: unknown) => (value === "" ? undefined : value);

export const productListQuerySchema = z.object({
  q: z.preprocess(blankToUndefined, z.string().trim().max(100).optional()),
  category: z.preprocess(blankToUndefined, z.string().trim().max(50).optional()),
  sort: z.preprocess(blankToUndefined, z.enum(SORT_OPTIONS).default("featured")),
  organic: z.preprocess(blankToUndefined, z.enum(["true"]).optional()),
  inSeason: z.preprocess(blankToUndefined, z.enum(["true"]).optional()),
  page: z.preprocess(blankToUndefined, z.coerce.number().int().min(1).max(10_000).default(1)),
  limit: z.preprocess(blankToUndefined, z.coerce.number().int().min(1).max(48).default(12)),
});

export type ProductListQuery = z.infer<typeof productListQuerySchema>;

export const productSlugSchema = z.object({
  slug: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug"),
});
