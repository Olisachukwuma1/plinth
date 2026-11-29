"use client";

import { ShoppingBag } from "lucide-react";
import { useState } from "react";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { Button } from "@/components/ui/button";
import { CartCount } from "./cart-count";

export function CartButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size="icon" className="relative" aria-label="Open cart" onClick={() => setOpen(true)}>
        <ShoppingBag />
        <CartCount />
      </Button>
      <CartDrawer open={open} onOpenChange={setOpen} />
    </>
  );
}
