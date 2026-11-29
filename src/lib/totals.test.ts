import { describe, expect, it } from "vitest";
import { FREE_SHIPPING_THRESHOLD_CENTS, SHIPPING_FLAT_CENTS } from "@/lib/shipping";
import { computeTotals } from "@/lib/totals";

describe("computeTotals", () => {
  it("sums price x qty in integer cents", () => {
    const t = computeTotals([
      { priceCents: 1999, qty: 2 },
      { priceCents: 505, qty: 3 },
    ]);
    expect(t.subtotalCents).toBe(1999 * 2 + 505 * 3);
    expect(t.itemCount).toBe(5);
    expect(Number.isInteger(t.totalCents)).toBe(true);
  });

  it("adds flat shipping below the free-shipping threshold", () => {
    const t = computeTotals([{ priceCents: 5000, qty: 1 }]);
    expect(t.shippingCents).toBe(SHIPPING_FLAT_CENTS);
    expect(t.totalCents).toBe(5000 + SHIPPING_FLAT_CENTS);
    expect(t.qualifiesForFreeShipping).toBe(false);
    expect(t.freeShippingRemainingCents).toBe(FREE_SHIPPING_THRESHOLD_CENTS - 5000);
  });

  it("charges shipping one cent below the threshold and none at the threshold", () => {
    const below = computeTotals([{ priceCents: FREE_SHIPPING_THRESHOLD_CENTS - 1, qty: 1 }]);
    expect(below.shippingCents).toBe(SHIPPING_FLAT_CENTS);
    expect(below.freeShippingRemainingCents).toBe(1);

    const at = computeTotals([{ priceCents: FREE_SHIPPING_THRESHOLD_CENTS, qty: 1 }]);
    expect(at.shippingCents).toBe(0);
    expect(at.qualifiesForFreeShipping).toBe(true);
    expect(at.freeShippingRemainingCents).toBe(0);
    expect(at.totalCents).toBe(FREE_SHIPPING_THRESHOLD_CENTS);
  });

  it("qualifies for free shipping by combining several lines", () => {
    const t = computeTotals([
      { priceCents: 4000, qty: 2 },
      { priceCents: 2500, qty: 2 },
    ]);
    expect(t.subtotalCents).toBe(13_000);
    expect(t.shippingCents).toBe(0);
    expect(t.totalCents).toBe(13_000);
  });

  it("prices produce per unit, whatever the unit is", () => {
    // 2 crates at $18.00 (the minimum order) plus 3 bunches at $2.50
    const t = computeTotals([
      { priceCents: 1800, qty: 2 },
      { priceCents: 250, qty: 3 },
    ]);
    expect(t.subtotalCents).toBe(4350);
    expect(t.itemCount).toBe(5);
    expect(t.totalCents).toBe(4350 + SHIPPING_FLAT_CENTS);
  });

  it("charges nothing for an empty cart", () => {
    const t = computeTotals([]);
    expect(t).toMatchObject({ subtotalCents: 0, shippingCents: 0, totalCents: 0, itemCount: 0 });
  });
});
