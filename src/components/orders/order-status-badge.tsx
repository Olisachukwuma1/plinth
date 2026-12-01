import { Badge } from "@/components/ui/badge";
import type { OrderCancelReason, OrderStatus } from "@/types";

const STYLE: Record<OrderStatus, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  pending: { label: "Pending", variant: "secondary" },
  paid: { label: "Paid", variant: "default" },
  shipped: { label: "Shipped", variant: "outline" },
  cancelled: { label: "Cancelled", variant: "destructive" },
};

/** Shows the refund state for orders that were cancelled because stock ran out. */
export function OrderStatusBadge({ status, cancelReason, refunded }: {
  status: OrderStatus;
  cancelReason?: OrderCancelReason;
  refunded?: boolean;
}) {
  const { variant } = STYLE[status];
  let label = STYLE[status].label;
  if (status === "cancelled" && cancelReason === "out_of_stock") {
    label = refunded ? "Cancelled, refunded" : "Cancelled, refund pending";
  }
  return <Badge variant={variant}>{label}</Badge>;
}
