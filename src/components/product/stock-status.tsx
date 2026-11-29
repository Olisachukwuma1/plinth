import { isLowStock } from "@/lib/stock";
import { cn } from "@/lib/utils";

export function stockLabel(stock: number, unit: string): string {
  if (stock <= 0) return "Out of stock";
  if (isLowStock(stock)) return `Only ${stock} ${unit} left`;
  return "In stock";
}

export function StockStatus({ stock, unit }: { stock: number; unit: string }) {
  const tone = stock <= 0 ? "bg-destructive" : isLowStock(stock) ? "bg-primary" : "bg-foreground/60";
  return (
    <p className="flex items-center gap-2 text-sm">
      <span className={cn("size-2 rounded-full", tone)} aria-hidden="true" />
      {stockLabel(stock, unit)}
    </p>
  );
}
