"use client";

import { useEffect } from "react";
import { selectCartCount, useCartStore } from "@/store/cart";

/** Navbar badge. The count is the sum of stored quantities (no prices involved). */
export function CartCount() {
  const count = useCartStore(selectCartCount);

  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  if (count === 0) return null;
  return (
    <span
      aria-label={`${count} items in cart`}
      className="bg-primary text-primary-foreground absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-medium"
    >
      {count}
    </span>
  );
}
