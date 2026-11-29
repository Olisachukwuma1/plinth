import { connectDB } from "@/lib/db";
import { computeTotals } from "@/lib/totals";
import type { CartLineInput } from "@/lib/validators/cart";
import { Product } from "@/models/product";
import type { UnavailableCartItem, ValidatedCart, ValidatedCartItem } from "@/types";

type CartProductLean = {
  _id: { toString(): string };
  slug: string;
  name: string;
  priceCents: number;
  stock: number;
  images: string[];
};

/** Builds trusted line items and totals. Prices and stock are read from MongoDB only. */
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
      .select("slug name priceCents stock images")
      .lean<CartProductLean[]>();
  }
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  const items: ValidatedCartItem[] = [];
  const unavailable: UnavailableCartItem[] = [];

  for (const [productId, want] of requested) {
    const product = byId.get(productId);
    if (!product) {
      unavailable.push({ productId, reason: "not_found" });
    } else if (product.stock <= 0) {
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
      });
    }
  }

  return { items, unavailable, ...computeTotals(items) };
}
