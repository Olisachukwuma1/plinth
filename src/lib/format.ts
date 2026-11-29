const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Display-only formatting. Money is stored and passed around as integer cents. */
export function formatPrice(cents: number): string {
  return usd.format(cents / 100);
}
