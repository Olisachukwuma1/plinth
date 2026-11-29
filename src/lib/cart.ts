import { connectDB } from "@/lib/db";
import { computeTotals } from "@/lib/totals";
import type { CartLineInput } from "@/lib/validators/cart";
import { Product } from "@/models/product";
import type { ProduceUnit, UnavailableCartItem, ValidatedCart, ValidatedCartItem } from "@/types";

type CartProductLean = {
  _id: { toString(): string };
  slug: string;
  name: string;
  priceCents: number;
  stock: number;
  images: string[];
  unit?: ProduceUnit | null;
  unitLabel?: string | null;
  minOrderQty?: number | null;
};

/**
 * Builds trusted line items and totals. Prices, stock and minimum order quantities
 * are read from MongoDB only. A line below its minimum order quantity is returned
 * with `belowMinimum: true` and `canCheckout` is false, so checkout can refuse it.
 */
export async function validateCart(lines: CartLineInput[]): Promise<ValidatedCart> {
  // Merge duplicate product ids, keeping the first-seen order.
  const requested = new Map<string, number>();
  for (const { productId, qty } of lines) {
    const id = productId.toLowerCase();
    requested.set(id, (requested.get(id) ?? 0) + qty);
  }

  let products: CartProductLean[] = [];
  if (requested.size > 0) {
    await connectDB();
    products = await Product.find({ _id: { $in: [...requested.keys()] } })
      .select("slug name priceCents stock images unit unitLabel minOrderQty")
      .lean<CartProductLean[]>();
  }
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  const items: ValidatedCartItem[] = [];
  const unavailable: UnavailableCartItem[] = [];

  for (const [productId, want] of requested) {
    const product = byId.get(productId);
    const minOrderQty = product?.minOrderQty ?? 1;
    if (!product) {
      unavailable.push({ productId, reason: "not_found" });
    } else if (product.stock <= 0 || product.stock < minOrderQty) {
      // Not enough stock to ever satisfy the minimum order.
      unavailable.push({ productId, reason: "out_of_stock" });
    } else {
      const qty = Math.min(want, product.stock);
      items.push({
        productId,
        slug: product.slug,
        name: product.name,
        image: product.images[0] ?? "/images/placeholder.svg",
        priceCents: product.priceCents,
        qty,
        lineTotalCents: product.priceCents * qty,
        stock: product.stock,
        adjusted: qty !== want,
        unit: product.unit ?? "kg",
        unitLabel: product.unitLabel ?? "1 kg",
        minOrderQty,
        belowMinimum: qty < minOrderQty,
      });
    }
  }

  return {
    items,
    unavailable,
    ...computeTotals(items),
    canCheckout: items.length > 0 && items.every((i) => !i.belowMinimum),
  };
}
