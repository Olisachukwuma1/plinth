import { describe, expect, it } from "vitest";
import { activeFilterCount, appliedFilters, clearAllHref, hasAnyFilter, shopHref, type UrlState } from "@/lib/shop-url";

const base: UrlState = { q: undefined, category: undefined, sort: "featured", page: 1, organic: undefined, inSeason: undefined };
const full: UrlState = { q: "mango", category: "Fruits", sort: "price-asc", page: 3, organic: "true", inSeason: "true" };

describe("shopHref", () => {
  it("is just /shop with no filters, and leaves out defaults", () => {
    expect(shopHref(base)).toBe("/shop");
    expect(shopHref({ ...base, sort: "featured", page: 1 })).toBe("/shop");
  });

  it("writes every applied parameter", () => {
    const url = new URL(shopHref(full), "http://x");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      q: "mango", category: "Fruits", organic: "true", inSeason: "true", sort: "price-asc", page: "3",
    });
  });

  it("applies overrides without mutating the state", () => {
    expect(shopHref(full, { organic: undefined, page: 1 })).not.toContain("organic");
    expect(full.organic).toBe("true");
  });

  it("encodes the search text", () => {
    expect(shopHref({ ...base, q: "red & green" })).toBe("/shop?q=red+%26+green");
  });
});

describe("hasAnyFilter", () => {
  it("is false for an unfiltered shop, even when sorted or paged", () => {
    expect(hasAnyFilter(base)).toBe(false);
    expect(hasAnyFilter({ ...base, sort: "newest", page: 4 })).toBe(false);
  });

  it("is true for a search, a category or either toggle", () => {
    expect(hasAnyFilter({ ...base, q: "rice" })).toBe(true);
    expect(hasAnyFilter({ ...base, category: "Vegetables" })).toBe(true);
    expect(hasAnyFilter({ ...base, organic: "true" })).toBe(true);
    expect(hasAnyFilter({ ...base, inSeason: "true" })).toBe(true);
  });
});

describe("activeFilterCount (the mobile badge)", () => {
  it("counts the category and the toggles but not the search or the sort", () => {
    expect(activeFilterCount(base)).toBe(0);
    expect(activeFilterCount({ ...base, q: "x", sort: "rating" })).toBe(0);
    expect(activeFilterCount({ ...base, category: "Fruits" })).toBe(1);
    expect(activeFilterCount(full)).toBe(3);
  });
});

describe("clearAllHref", () => {
  it("removes the search, category and toggles and returns to page 1", () => {
    expect(clearAllHref({ ...full, sort: "featured" })).toBe("/shop");
  });

  it("keeps the chosen sort order", () => {
    expect(clearAllHref(full)).toBe("/shop?sort=price-asc");
  });
});

describe("appliedFilters (the removable chips)", () => {
  it("is empty when nothing is applied", () => {
    expect(appliedFilters(base)).toEqual([]);
  });

  it("lists each applied filter once, with the override that removes just that one", () => {
    const chips = appliedFilters(full);
    expect(chips.map((c) => c.id)).toEqual(["category", "organic", "inSeason", "q"]);
    expect(chips.map((c) => c.label)).toEqual(["Fruits", "Organic", "In season", "Search: mango"]);

    const withoutOrganic = shopHref(full, { ...chips[1].clear, page: 1 });
    expect(withoutOrganic).toContain("category=Fruits");
    expect(withoutOrganic).toContain("inSeason=true");
    expect(withoutOrganic).not.toContain("organic");
  });

  it("shortens a very long search so the chip stays readable", () => {
    const chip = appliedFilters({ ...base, q: "a".repeat(80) })[0];
    expect(chip.label.length).toBeLessThan(40);
    expect(chip.label.endsWith("…")).toBe(true);
  });
});
