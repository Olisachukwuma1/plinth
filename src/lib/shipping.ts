/** Free shipping threshold: $120, in integer cents. Server-side source of truth. */
export const FREE_SHIPPING_THRESHOLD_CENTS = 12_000;

/** Flat demo shipping fee below the threshold: $8.00. */
export const SHIPPING_FLAT_CENTS = 800;

export function shippingCentsFor(subtotalCents: number): number {
  if (subtotalCents <= 0) return 0;
  return subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_FLAT_CENTS;
}
