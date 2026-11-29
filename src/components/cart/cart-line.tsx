"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { skipOptimization } from "@/lib/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { useCartStore } from "@/store/cart";
import type { ValidatedCartItem } from "@/types";

/** Renders one trusted line. All displayed values come from the validate response. */
export function CartLine({ item, busy, onNavigate }: { item: ValidatedCartItem; busy: boolean; onNavigate: () => void }) {
  const setQty = useCartStore((s) => s.setQty);
  const remove = useCartStore((s) => s.remove);

  return (
    <li className="flex gap-3 py-4">
      <div className="bg-muted relative size-20 shrink-0 overflow-hidden rounded-lg border">
        <Image src={item.image} alt="" fill unoptimized={skipOptimization(item.image)} sizes="80px" className="object-cover" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/product/${item.slug}`} onClick={onNavigate} className="truncate font-medium hover:underline">
            {item.name}
          </Link>
          <p className="font-medium">{formatPrice(item.lineTotalCents)}</p>
        </div>
        <p className="text-muted-foreground text-sm">{formatPrice(item.priceCents)} / {item.unit} · {item.unitLabel}</p>
        {item.belowMinimum && <p className="text-destructive text-xs">Minimum order is {item.minOrderQty}</p>}
        {item.adjusted && <p className="text-primary text-xs">Only {item.stock} available</p>}
        <div className="mt-auto flex items-center justify-between pt-2">
          <div className="flex items-center rounded-lg border" role="group" aria-label={`Quantity for ${item.name}`}>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Decrease quantity"
              disabled={busy || item.qty <= item.minOrderQty}
              onClick={() => setQty(item.productId, item.qty - 1)}
            >
              <Minus />
            </Button>
            <span className="w-7 text-center text-sm tabular-nums">{item.qty}</span>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Increase quantity"
              disabled={busy || item.qty >= item.stock}
              onClick={() => setQty(item.productId, item.qty + 1)}
            >
              <Plus />
            </Button>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label={`Remove ${item.name}`} disabled={busy} onClick={() => remove(item.productId)}>
            <Trash2 />
          </Button>
        </div>
      </div>
    </li>
  );
}
