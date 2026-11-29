"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/store/cart";
import { CartLine } from "./cart-line";
import { CheckoutButton } from "./checkout-button";
import { FreeShippingProgress } from "./free-shipping-progress";
import { useValidatedCart } from "./use-validated-cart";

export function CartDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const hasItems = useCartStore((s) => s.items.length > 0);
  const { cart, status, notice, retry } = useValidatedCart(open);
  const busy = status === "loading";
  const close = () => onOpenChange(false);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="font-heading text-xl">Your cart</SheetTitle>
          <SheetDescription>Prices and stock are checked with the server.</SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4" aria-busy={busy}>
          {!hasItems && (
            <div className="py-16 text-center">
              <p className="font-medium">Your cart is empty.</p>
              <Link href="/shop" onClick={close} className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>
                Browse the shop
              </Link>
            </div>
          )}

          {hasItems && !cart && status !== "error" && <CartSkeleton />}

          {status === "error" && (
            <div className="py-12 text-center" role="alert">
              <p className="font-medium">Could not check your cart.</p>
              <Button variant="outline" className="mt-4" onClick={retry}>
                Try again
              </Button>
            </div>
          )}

          {hasItems && cart && status !== "error" && (
            <>
              {notice && (
                <p role="status" className="bg-muted mt-4 rounded-lg p-3 text-sm">
                  {notice}
                </p>
              )}
              <ul className={cn("divide-y", busy && "opacity-60")}>
                {cart.items.map((item) => (
                  <CartLine key={item.productId} item={item} busy={busy} onNavigate={close} />
                ))}
              </ul>
            </>
          )}
        </div>

        {hasItems && cart && status !== "error" && (
          <SheetFooter className="border-t">
            <FreeShippingProgress {...cart} />
            <dl className="mt-2 space-y-1 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd>{formatPrice(cart.subtotalCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Shipping</dt>
                <dd>{cart.shippingCents === 0 ? "Free" : formatPrice(cart.shippingCents)}</dd>
              </div>
              <div className="flex justify-between border-t pt-2 font-medium">
                <dt>Total</dt>
                <dd>{formatPrice(cart.totalCents)}</dd>
              </div>
            </dl>
            <p className="text-muted-foreground text-xs">Demo store, Stripe test mode, no real orders.</p>
            <CheckoutButton disabled={busy || cart.items.length === 0} onConflict={retry} />
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}

function CartSkeleton() {
  return (
    <div className="space-y-4 py-4" aria-hidden="true">
      {Array.from({ length: 2 }, (_, i) => (
        <div key={i} className="flex gap-3">
          <Skeleton className="size-20 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
