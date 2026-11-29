import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/types";

const STYLE: Record<OrderStatus, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  pending: { label: "Pending", variant: "secondary" },
  paid: { label: "Paid", variant: "default" },
  shipped: { label: "Shipped", variant: "outline" },
  cancelled: { label: "Cancelled", variant: "destructive" },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { label, variant } = STYLE[status];
  return <Badge variant={variant}>{label}</Badge>;
}
