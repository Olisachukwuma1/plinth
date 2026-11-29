import { validateCart } from "@/lib/cart";
import { connectDB } from "@/lib/db";
import { appUrl, getStripe } from "@/lib/stripe";
import type { CartLineInput } from "@/lib/validators/cart";
import { Order } from "@/models/order";

export class CheckoutError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

/**
 * Re-reads prices and stock from MongoDB, creates a pending order, then a Stripe
 * Checkout session built only from those database values. The client's prices
 * and totals are never used.
 */
export async function createCheckout(
  user: { id: string; email?: string | null },
  lines: CartLineInput[],
): Promise<{ url: string }> {
  const cart = await validateCart(lines);

  const adjusted = cart.items.filter((i) => i.adjusted).map((i) => ({ productId: i.productId, available: i.stock }));
  if (cart.items.length === 0 || cart.unavailable.length > 0 || adjusted.length > 0) {
    throw new CheckoutError(409, "Some items are unavailable or low on stock", {
      unavailable: cart.unavailable,
      adjusted,
    });
  }

  // The server enforces the minimum order quantity, whatever the client sent.
  const belowMinimum = cart.items
    .filter((i) => i.belowMinimum)
    .map((i) => ({ productId: i.productId, name: i.name, qty: i.qty, minOrderQty: i.minOrderQty }));
  if (belowMinimum.length > 0) {
    throw new CheckoutError(422, "Minimum order quantity not met", { belowMinimum });
  }

  await connectDB();
  const order = await Order.create({
    user: user.id,
    items: cart.items.map(({ productId, name, priceCents, qty, unit, unitLabel }) => ({
      productId,
      name,
      priceCents,
      qty,
      unit,
      unitLabel,
    })),
    shippingCents: cart.shippingCents,
    totalCents: cart.totalCents,
    status: "pending",
  });
  const orderId = order._id.toString();

  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      line_items: cart.items.map((i) => ({
        quantity: i.qty,
        price_data: { currency: "usd", unit_amount: i.priceCents, product_data: { name: `${i.name} (${i.unitLabel})` } },
      })),
      shipping_address_collection: { allowed_countries: ["US", "CA", "GB"] },
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            display_name: cart.shippingCents === 0 ? "Free shipping" : "Standard shipping",
            fixed_amount: { amount: cart.shippingCents, currency: "usd" },
          },
        },
      ],
      customer_email: user.email ?? undefined,
      client_reference_id: orderId,
      metadata: { orderId },
      success_url: `${appUrl()}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl()}/shop`,
    });
    if (!session.url) throw new Error("Stripe returned no checkout URL");
    await Order.updateOne({ _id: order._id }, { $set: { stripeSessionId: session.id } });
    return { url: session.url };
  } catch (err) {
    await Order.updateOne({ _id: order._id }, { $set: { status: "cancelled" } });
    console.error("Stripe session failed:", err instanceof Error ? err.message : "unknown");
    throw new CheckoutError(502, "Could not start checkout. Please try again.");
  }
}
