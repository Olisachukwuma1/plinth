import mongoose from "mongoose";
import type Stripe from "stripe";
import { connectDB } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { Order } from "@/models/order";
import { Product } from "@/models/product";

/**
 * paid:     the order was fulfilled and stock decremented.
 * refunded: stock ran out before payment completed, so the order was cancelled and refunded in full.
 * ignored:  nothing to do (replay, unpaid session, unknown order, amount mismatch).
 */
export type WebhookResult = "paid" | "refunded" | "ignored";

class InsufficientStockError extends Error {
  constructor(public productId: string) {
    super("Insufficient stock");
  }
}

function shippingFrom(session: Stripe.Checkout.Session) {
  const details = session.collected_information?.shipping_details;
  const a = details?.address;
  if (!details || !a?.line1 || !a.city || !a.postal_code || !a.country) return undefined;
  return {
    name: details.name ?? "",
    line1: a.line1,
    line2: a.line2 ?? undefined,
    city: a.city,
    state: a.state ?? undefined,
    postalCode: a.postal_code,
    country: a.country,
  };
}

function paymentIntentIdOf(session: Stripe.Checkout.Session): string | undefined {
  const pi = session.payment_intent;
  return typeof pi === "string" ? pi : (pi?.id ?? undefined);
}

/**
 * One transaction: claim the pending order as paid, then take each item's stock with a
 * conditional decrement (stock must be >= qty). If any item is short, the whole
 * transaction rolls back, so no stock moves and the order stays pending.
 */
async function tryFulfil(
  orderId: string,
  session: Stripe.Checkout.Session,
  paymentIntentId: string | undefined,
): Promise<"paid" | "insufficient" | "ignored"> {
  const dbSession = await mongoose.startSession();
  let result: "paid" | "ignored" = "ignored";
  try {
    await dbSession.withTransaction(async () => {
      result = "ignored"; // reset: withTransaction may retry this callback after a write conflict
      const order = await Order.findOneAndUpdate(
        // totalCents must equal what Stripe actually charged.
        { _id: orderId, status: "pending", stripeSessionId: session.id, totalCents: session.amount_total ?? -1 },
        { $set: { status: "paid", paymentIntentId, shippingAddress: shippingFrom(session) } },
        { session: dbSession, new: true },
      );
      if (!order) return;

      for (const item of order.items) {
        const res = await Product.updateOne(
          { _id: item.productId, stock: { $gte: item.qty } },
          { $inc: { stock: -item.qty } },
          { session: dbSession },
        );
        // Two buyers racing for the last unit conflict here: the loser sees too little stock.
        if (res.modifiedCount !== 1) throw new InsufficientStockError(String(item.productId));
      }
      result = "paid";
    });
  } catch (err) {
    if (err instanceof InsufficientStockError) return "insufficient";
    throw err;
  } finally {
    await dbSession.endSession();
  }
  return result;
}

/**
 * Refunds a cancelled out_of_stock order in full. Safe to call any number of times:
 * it does nothing unless the order is cancelled for stock and not yet refunded, and the
 * Stripe idempotency key makes a retry after a failed or lost call return the same refund.
 */
async function ensureRefund(orderId: string): Promise<WebhookResult> {
  const order = await Order.findById(orderId).select("status cancelReason paymentIntentId stripeRefundId").lean();
  if (!order || order.status !== "cancelled" || order.cancelReason !== "out_of_stock" || order.stripeRefundId) {
    return "ignored";
  }
  if (!order.paymentIntentId) throw new Error(`Cannot refund order ${orderId}: no payment intent recorded`);

  const refund = await getStripe().refunds.create(
    { payment_intent: order.paymentIntentId, metadata: { orderId, reason: "out_of_stock" } },
    { idempotencyKey: `refund-out-of-stock-${orderId}` },
  );
  await Order.updateOne(
    { _id: orderId, stripeRefundId: { $exists: false } },
    { $set: { stripeRefundId: refund.id, refundedAt: new Date() } },
  );
  console.warn("Refunded order because stock ran out:", orderId);
  return "refunded";
}

/**
 * Handles a paid Checkout Session. Idempotent end to end:
 * - fulfilment only matches a "pending" order, so a replay cannot decrement stock twice;
 * - if stock is short the order is cancelled (also only from "pending") and refunded once;
 * - a replay, or a retry after a failed refund call, finishes the refund and nothing else.
 */
export async function handleCheckoutPaid(session: Stripe.Checkout.Session): Promise<WebhookResult> {
  if (session.payment_status !== "paid") return "ignored";
  const orderId = session.metadata?.orderId;
  if (!orderId || !mongoose.isValidObjectId(orderId)) return "ignored";

  await connectDB();
  const paymentIntentId = paymentIntentIdOf(session);

  const outcome = await tryFulfil(orderId, session, paymentIntentId);
  if (outcome === "paid") return "paid";

  if (outcome === "insufficient") {
    // Claim the cancellation. Only the first event moves the order from pending to cancelled.
    await Order.findOneAndUpdate(
      { _id: orderId, status: "pending", stripeSessionId: session.id, totalCents: session.amount_total ?? -1 },
      { $set: { status: "cancelled", cancelReason: "out_of_stock", paymentIntentId, shippingAddress: shippingFrom(session) } },
    );
  }

  // Covers the first refund, and also a replay or retry where the refund was interrupted.
  return ensureRefund(orderId);
}

/** An abandoned Checkout session expires: cancel the still-pending order. */
export async function handleCheckoutExpired(session: Stripe.Checkout.Session): Promise<void> {
  const orderId = session.metadata?.orderId;
  if (!orderId || !mongoose.isValidObjectId(orderId)) return;
  await connectDB();
  await Order.updateOne(
    { _id: orderId, status: "pending", stripeSessionId: session.id },
    { $set: { status: "cancelled", cancelReason: "expired" } },
  );
}
