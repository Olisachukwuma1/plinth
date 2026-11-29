import { FREE_SHIPPING_THRESHOLD_CENTS, shippingCentsFor } from "@/lib/shipping";

export interface Totals {
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  freeShippingThresholdCents: number;
  freeShippingRemainingCents: number;
  qualifiesForFreeShipping: boolean;
}

/**
 * Pure money maths on trusted lines (price and qty already come from the database).
 * Everything is integer cents.
 */
export function computeTotals(lines: { priceCents: number; qty: number }[]): Totals {
  const subtotalCents = lines.reduce((sum, l) => sum + l.priceCents * l.qty, 0);
  const shippingCents = shippingCentsFor(subtotalCents);
  return {
    itemCount: lines.reduce((n, l) => n + l.qty, 0),
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
    freeShippingRemainingCents: Math.max(0, FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents),
    qualifiesForFreeShipping: subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS,
  };
}
