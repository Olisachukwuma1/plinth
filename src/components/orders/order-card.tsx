import { formatPrice } from "@/lib/format";
import type { OrderDTO } from "@/types";
import { OrderStatusBadge } from "./order-status-badge";

const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

export function OrderCard({ order }: { order: OrderDTO }) {
  return (
    <li className="bg-card rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">Order #{order.id.slice(-8).toUpperCase()}</p>
          <p className="text-muted-foreground text-xs">{date.format(new Date(order.createdAt))} UTC</p>
        </div>
        <OrderStatusBadge status={order.status} cancelReason={order.cancelReason} refunded={order.refunded} />
      </div>
      {order.status === "cancelled" && order.cancelReason === "out_of_stock" && (
        <p role="note" className="bg-muted mt-3 rounded-lg p-3 text-sm">
          {order.refunded
            ? "An item sold out before your payment completed, so this order was cancelled and your payment was refunded in full."
            : "An item sold out before your payment completed, so this order was cancelled. Your full refund is being processed."}
        </p>
      )}
      <ul className="text-muted-foreground mt-3 space-y-1 text-sm">
        {order.items.map((i) => (
          <li key={i.productId} className="flex justify-between gap-4">
            <span className="truncate">
              {i.qty} x {i.name}{i.unitLabel ? ` (${i.unitLabel})` : ""}
            </span>
            <span>{formatPrice(i.priceCents * i.qty)}</span>
          </li>
        ))}
        <li className="flex justify-between gap-4">
          <span>Shipping</span>
          <span>{order.shippingCents === 0 ? "Free" : formatPrice(order.shippingCents)}</span>
        </li>
      </ul>
      <p className="mt-3 flex justify-between border-t pt-3 font-medium">
        <span>Total</span>
        <span>{formatPrice(order.totalCents)}</span>
      </p>
    </li>
  );
}
