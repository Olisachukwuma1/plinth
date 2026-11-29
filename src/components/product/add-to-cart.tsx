"use client";

import { Minus, Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/store/cart";

export function AddToCart({ productId, stock }: { productId: string; stock: number }) {
  const add = useCartStore((s) => s.add);
  const inCart = useCartStore((s) => s.items.find((i) => i.productId === productId)?.qty ?? 0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const remaining = Math.max(0, stock - inCart);
  const soldOut = stock <= 0;
  const atLimit = !soldOut && remaining === 0;
  const chosen = Math.min(qty, Math.max(1, remaining));

  function handleAdd() {
    // stock is only a UI hint here; the server re-checks stock and price at checkout.
    add(productId, chosen, stock);
    setQty(1);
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
            disabled={soldOut || chosen <= 1}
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
        <Button type="button" size="lg" className="h-9 flex-1" disabled={soldOut || atLimit} onClick={handleAdd}>
          <ShoppingBag data-icon="inline-start" />
          {soldOut ? "Out of stock" : atLimit ? "All available in cart" : "Add to cart"}
        </Button>
      </div>
      <p role="status" className="text-muted-foreground min-h-5 text-sm">
        {added && inCart > 0 ? `${inCart} in your cart` : ""}
      </p>
    </div>
  );
}
