/** The produce categories, in display order. Used by filters, the admin form and the seed. */
export const CATEGORIES = [
  "Grains & Beans",
  "Vegetables",
  "Fruits",
  "Tubers & Roots",
  "Spices & Herbs",
] as const;

export type Category = (typeof CATEGORIES)[number];
