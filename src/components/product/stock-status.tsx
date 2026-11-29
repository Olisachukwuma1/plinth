import { cn } from "@/lib/utils";

const LOW_STOCK = 5;

export function stockLabel(stock: number): string {
  if (stock <= 0) return "Out of stock";
  if (stock <= LOW_STOCK) return `Only ${stock} left`;
  return "In stock";
}

export function StockStatus({ stock }: { stock: number }) {
  const tone = stock <= 0 ? "bg-destructive" : stock <= LOW_STOCK ? "bg-primary" : "bg-foreground/60";
  return (
    <p className="flex items-center gap-2 text-sm">
      <span className={cn("size-2 rounded-full", tone)} aria-hidden="true" />
      {stockLabel(stock)}
    </p>
  );
}
