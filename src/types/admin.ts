import type { OrderStatus } from "@/types";

export const DASHBOARD_PERIODS = ["7 days", "30 days", "90 days"] as const;
export type DashboardPeriod = (typeof DASHBOARD_PERIODS)[number];

/** All money is integer cents. The dashboard formats it for display only. */
export interface PeriodStats {
  revenueCents: number;
  orders: number;
  /** Cancelled orders are treated as refunds. */
  refunds: number;
  refundCents: number;
  avgOrderCents: number;
  /** Change vs the previous period of the same length, e.g. "+4.7%". "–" when there is no baseline. */
  revenueChange: string;
  orderChange: string;
  refundChange: string;
  /** One entry per day (UTC), oldest first. All series below have the same length as `days`. */
  days: string[];
  revenue: number[];
  refundValue: number[];
  /** Orders that count as sales (paid + shipped) and cancelled orders, per day. */
  salesCount: number[];
  cancelledCount: number[];
  /** Revenue per day split by fulfilment state. */
  shippedRevenue: number[];
  paidRevenue: number[];
  /** Order counts by status in the period: pending, paid, shipped, cancelled. */
  statusCounts: [number, number, number, number];
  /** Order value by state in the period. */
  streams: { paidCents: number; shippedCents: number; pendingCents: number };
}

export interface WorkItem {
  id: string;
  name: string;
  description: string;
  customer: string;
  totalCents: number;
  status: OrderStatus;
  timestamp: string;
  /** For orders cancelled because stock ran out: whether the refund has gone through. */
  refund: "refunded" | "pending" | null;
}

export interface ActivityRow {
  id: string;
  event: string;
  source: "Order" | "Inventory";
  status: string;
  time: string;
}

export interface DashboardData {
  periods: Record<DashboardPeriod, PeriodStats>;
  work: WorkItem[];
  activity: ActivityRow[];
  lowStockCount: number;
  /** True for the demo account: the UI shows a banner and hides every action. The server refuses them anyway. */
  readOnly: boolean;
}
