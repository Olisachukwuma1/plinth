import mongoose from "mongoose";
import type Stripe from "stripe";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/order";
import { Product } from "@/models/product";

export type WebhookResult = "paid" | "ignored";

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

/**
 * Marks the order paid and decrements stock in one transaction. Idempotent: the
 * update only matches a "pending" order, so a retried or duplicate event does
 * nothing. Stock never goes below zero.
 */
export async function handleCheckoutPaid(session: Stripe.Checkout.Session): Promise<WebhookResult> {
  if (session.payment_status !== "paid") return "ignored";
  const orderId = session.metadata?.orderId;
  if (!orderId || !mongoose.isValidObjectId(orderId)) return "ignored";

  await connectDB();
  const dbSession = await mongoose.startSession();
  let result: WebhookResult = "ignored";
  try {
    await dbSession.withTransaction(async () => {
      result = "ignored"; // reset: withTransaction may retry this callback
      const order = await Order.findOneAndUpdate(
        // totalCents must equal what Stripe actually charged.
        { _id: orderId, status: "pending", stripeSessionId: session.id, totalCents: session.amount_total ?? -1 },
        { $set: { status: "paid", shippingAddress: shippingFrom(session) } },
        { session: dbSession, new: true },
      );
      if (!order) return;

      for (const item of order.items) {
        await Product.updateOne(
          { _id: item.productId },
          [{ $set: { stock: { $max: [0, { $subtract: ["$stock", item.qty] }] } } }],
          { session: dbSession },
        );
      }
      result = "paid";
    });
  } finally {
    await dbSession.endSession();
  }

  if (result === "ignored") {
    const existing = await Order.findById(orderId).select("status").lean();
    if (existing?.status === "pending") console.warn("Webhook: paid session did not match order", orderId);
  }
  return result;
}

/** An abandoned Checkout session expires: cancel the still-pending order. */
export async function handleCheckoutExpired(session: Stripe.Checkout.Session): Promise<void> {
  const orderId = session.metadata?.orderId;
  if (!orderId || !mongoose.isValidObjectId(orderId)) return;
  await connectDB();
  await Order.updateOne({ _id: orderId, status: "pending", stripeSessionId: session.id }, { $set: { status: "cancelled" } });
}
