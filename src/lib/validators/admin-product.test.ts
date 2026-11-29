import { describe, expect, it } from "vitest";
import { productFormSchema } from "@/lib/validators/admin-product";

const valid = {
  name: "Roma Tomatoes",
  slug: "",
  description: "Firm, meaty tomatoes picked ripe.",
  price: "18.00",
  category: "Vegetables",
  stock: "30",
  rating: "4.5",
  featured: false,
  unit: "crate",
  unitLabel: "6 kg crate",
  origin: "Jos Plateau",
  harvestDate: "2026-01-02",
  organic: true,
  inSeason: true,
  minOrderQty: "2",
  images: "/images/placeholder.svg",
  specs: "Grade: A",
};

describe("productFormSchema", () => {
  it("parses produce fields and converts the price to integer cents", () => {
    const out = productFormSchema.parse(valid);
    expect(out.price).toBe(1800);
    expect(out.unit).toBe("crate");
    expect(out.minOrderQty).toBe(2);
    expect(out.harvestDate).toBeInstanceOf(Date);
    expect(out.harvestDate.toISOString()).toBe("2026-01-02T00:00:00.000Z");
  });

  it("rejects an unknown unit, a bad category and a minimum below 1", () => {
    expect(productFormSchema.safeParse({ ...valid, unit: "tonne" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...valid, category: "Desk furniture" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...valid, minOrderQty: "0" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...valid, minOrderQty: "1.5" }).success).toBe(false);
  });

  it("rejects an invalid or future harvest date", () => {
    expect(productFormSchema.safeParse({ ...valid, harvestDate: "2026-02-31" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...valid, harvestDate: "" }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...valid, harvestDate: "2999-01-01" }).success).toBe(false);
  });
});
