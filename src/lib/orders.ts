import { connectDB } from "@/lib/db";
import { Order } from "@/models/order";
import type { OrderDTO, OrderItem, OrderStatus } from "@/types";

type OrderLean = {
  _id: { toString(): string };
  status: OrderStatus;
  totalCents: number;
  shippingCents?: number | null;
  createdAt: Date;
  cancelReason?: OrderDTO["cancelReason"] | null;
  stripeRefundId?: string | null;
  items: { productId: { toString(): string }; name: string; priceCents: number; qty: number; unit?: OrderItem["unit"] | null; unitLabel?: string | null }[];
};

function toDTO(o: OrderLean): OrderDTO {
  return {
    id: o._id.toString(),
    status: o.status,
    totalCents: o.totalCents,
    shippingCents: o.shippingCents ?? 0,
    createdAt: o.createdAt.toISOString(),
    cancelReason: o.cancelReason ?? undefined,
    refunded: Boolean(o.stripeRefundId),
    items: o.items.map((i) => ({
      productId: i.productId.toString(),
      name: i.name,
      priceCents: i.priceCents,
      qty: i.qty,
      unit: i.unit ?? undefined,
      unitLabel: i.unitLabel ?? undefined,
    })),
  };
}

export async function listUserOrders(userId: string): Promise<OrderDTO[]> {
  await connectDB();
  const docs = await Order.find({ user: userId }).sort({ createdAt: -1 }).limit(100).lean<OrderLean[]>();
  return docs.map(toDTO);
}

/** Looks up by Stripe session id, scoped to the owner so one user cannot read another's order. */
export async function getUserOrderBySession(userId: string, sessionId: string): Promise<OrderDTO | null> {
  await connectDB();
  const doc = await Order.findOne({ user: userId, stripeSessionId: sessionId }).lean<OrderLean | null>();
  return doc ? toDTO(doc) : null;
}
