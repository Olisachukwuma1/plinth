const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** Display-only formatting. Money is stored and passed around as integer cents. */
export function formatPrice(cents: number): string {
  return usd.format(cents / 100);
}

/** "$4.50 / kg": price per one unit, for display only. */
export function formatPricePerUnit(cents: number, unit: string): string {
  return `${formatPrice(cents)} / ${unit}`;
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const DAY_MS = 86_400_000;

/** "Harvested today", "Harvested yesterday", "Harvested 3 days ago". Compares UTC calendar days. */
export function formatHarvested(iso: string | null, now: Date = new Date()): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  const day = (x: Date) => Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate());
  const diff = Math.round((day(d) - day(now)) / DAY_MS);
  return `Harvested ${relative.format(diff, "day")}`;
}
