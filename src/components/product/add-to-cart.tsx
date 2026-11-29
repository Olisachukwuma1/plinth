"use client";

import { Minus, Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/store/cart";

export function AddToCart({ productId, stock, minOrderQty }: { productId: string; stock: number; minOrderQty: number }) {
  const add = useCartStore((s) => s.add);
  const inCart = useCartStore((s) => s.items.find((i) => i.productId === productId)?.qty ?? 0);
  const [qty, setQty] = useState(minOrderQty);
  const [added, setAdded] = useState(false);

  const remaining = Math.max(0, stock - inCart);
  // The first add must reach the minimum; later adds only need to fit the stock.
  const floor = inCart >= minOrderQty ? 1 : Math.max(1, minOrderQty - inCart);
  const soldOut = stock <= 0 || stock < minOrderQty;
  const atLimit = !soldOut && remaining === 0;
  const chosen = Math.min(Math.max(qty, floor), Math.max(floor, remaining));

  function handleAdd() {
    // This is only a UI guard. The server enforces stock and the minimum order at checkout.
    add(productId, chosen, stock);
    setQty(minOrderQty);
    setAdded(true);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex items-center rounded-lg border" role="group" aria-label="Quantity">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Decrease quantity"
            disabled={soldOut || chosen <= floor}
            onClick={() => setQty(chosen - 1)}
          >
            <Minus />
          </Button>
          <span className="w-8 text-center tabular-nums" aria-live="polite">
            {chosen}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Increase quantity"
            disabled={soldOut || chosen >= remaining}
            onClick={() => setQty(chosen + 1)}
          >
            <Plus />
          </Button>
        </div>
        <Button type="button" size="lg" className="h-9 flex-1" disabled={soldOut || atLimit || remaining < floor} onClick={handleAdd}>
          <ShoppingBag data-icon="inline-start" />
          {soldOut ? "Out of stock" : atLimit ? "All available in cart" : "Add to cart"}
        </Button>
      </div>
      {minOrderQty > 1 && <p className="text-muted-foreground text-sm">Minimum order: {minOrderQty}</p>}
      <p role="status" className="text-muted-foreground min-h-5 text-sm">
        {added && inCart > 0 ? `${inCart} in your cart` : ""}
      </p>
    </div>
  );
}
