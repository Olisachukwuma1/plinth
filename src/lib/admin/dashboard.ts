import { requireStaff } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/order";
import { Product } from "@/models/product";
import "@/models/user"; // registers the User model for populate()
import { ORDER_STATUSES, type OrderStatus } from "@/types";
import {
  DASHBOARD_PERIODS,
  type ActivityRow,
  type DashboardData,
  type DashboardPeriod,
  type PeriodStats,
  type WorkItem,
} from "@/types/admin";

const DAY_MS = 86_400_000;
const LOW_STOCK = 5;
const PERIOD_DAYS: Record<DashboardPeriod, number> = { "7 days": 7, "30 days": 30, "90 days": 90 };

const dayLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const stamp = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

type Bucket = { count: number; cents: number };
type Totals = Map<string, Bucket>;

const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const shortId = (id: { toString(): string }) => id.toString().slice(-8).toUpperCase();

function change(current: number, previous: number): string {
  if (previous === 0) return "–";
  const pct = ((current - previous) / previous) * 100;
  return `${pct >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(1)}%`;
}

function build(totals: Totals, todayMs: number, days: number): PeriodStats {
  const get = (key: string, status: OrderStatus): Bucket => totals.get(`${key}|${status}`) ?? { count: 0, cents: 0 };
  const keys = Array.from({ length: days }, (_, i) => dayKey(todayMs - (days - 1 - i) * DAY_MS));
  const prevKeys = Array.from({ length: days }, (_, i) => dayKey(todayMs - (2 * days - 1 - i) * DAY_MS));

  const sum = (ks: string[], statuses: OrderStatus[], field: keyof Bucket) =>
    ks.reduce((t, k) => t + statuses.reduce((s, st) => s + get(k, st)[field], 0), 0);

  const SALES: OrderStatus[] = ["paid", "shipped"];
  const revenueCents = sum(keys, SALES, "cents");
  const orders = sum(keys, SALES, "count");
  const refunds = sum(keys, ["cancelled"], "count");
  const refundCents = sum(keys, ["cancelled"], "cents");

  const statusCounts = ORDER_STATUSES.map((st) => sum(keys, [st], "count")) as PeriodStats["statusCounts"];

  return {
    revenueCents,
    orders,
    refunds,
    refundCents,
    avgOrderCents: orders > 0 ? Math.round(revenueCents / orders) : 0,
    revenueChange: change(revenueCents, sum(prevKeys, SALES, "cents")),
    orderChange: change(orders, sum(prevKeys, SALES, "count")),
    refundChange: change(refunds, sum(prevKeys, ["cancelled"], "count")),
    days: keys.map((k) => dayLabel.format(new Date(`${k}T00:00:00Z`))),
    revenue: keys.map((k) => sum([k], SALES, "cents")),
    refundValue: keys.map((k) => sum([k], ["cancelled"], "cents")),
    salesCount: keys.map((k) => sum([k], SALES, "count")),
    cancelledCount: keys.map((k) => sum([k], ["cancelled"], "count")),
    shippedRevenue: keys.map((k) => get(k, "shipped").cents),
    paidRevenue: keys.map((k) => get(k, "paid").cents),
    statusCounts,
    streams: {
      paidCents: sum(keys, ["paid"], "cents"),
      shippedCents: sum(keys, ["shipped"], "cents"),
      pendingCents: sum(keys, ["pending"], "cents"),
    },
  };
}

type OrderRow = {
  _id: { toString(): string };
  status: OrderStatus;
  totalCents: number;
  createdAt: Date;
  items: { name: string; qty: number }[];
  user: { name?: string; email?: string } | null;
  cancelReason?: string | null;
  stripeRefundId?: string | null;
};

/** Orders cancelled because stock ran out are refunded: "refunded" once Stripe confirms, else "pending". */
const refundState = (o: OrderRow): WorkItem["refund"] =>
  o.status === "cancelled" && o.cancelReason === "out_of_stock" ? (o.stripeRefundId ? "refunded" : "pending") : null;

const itemsSummary = (items: OrderRow["items"]) => {
  const text = items.map((i) => `${i.qty} x ${i.name}`).join(", ");
  return text.length > 90 ? `${text.slice(0, 87)}...` : text;
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

async function loadWork(): Promise<WorkItem[]> {
  const lanes = await Promise.all(
    ORDER_STATUSES.map((status) =>
      Order.find({ status })
        .sort({ createdAt: -1 })
        .limit(12)
        .populate<{ user: OrderRow["user"] }>("user", "name email")
        .lean<OrderRow[]>(),
    ),
  );
  return lanes.flat().map((o) => ({
    id: o._id.toString(),
    name: `Order #${shortId(o._id)}`,
    description: (refundState(o) === "refunded" ? "Out of stock at payment. Refunded in full. " : refundState(o) === "pending" ? "Out of stock at payment. Refund pending. " : "") + itemsSummary(o.items),
    customer: o.user?.name ?? o.user?.email ?? "Deleted user",
    totalCents: o.totalCents,
    status: o.status,
    timestamp: stamp.format(o.createdAt),
    refund: refundState(o),
  }));
}

async function loadActivity(): Promise<{ rows: ActivityRow[]; lowStockCount: number }> {
  const [orders, lowStock, lowStockCount] = await Promise.all([
    Order.find().sort({ createdAt: -1 }).limit(6).lean<OrderRow[]>(),
    Product.find({ stock: { $lte: LOW_STOCK } })
      .sort({ stock: 1, name: 1 })
      .limit(4)
      .select("name stock")
      .lean<{ _id: { toString(): string }; name: string; stock: number }[]>(),
    Product.countDocuments({ stock: { $lte: LOW_STOCK } }),
  ]);

  const rows: ActivityRow[] = [
    ...orders.map((o) => ({
      id: `order-${o._id.toString()}`,
      event: `Order #${shortId(o._id)}`,
      source: "Order" as const,
      status: refundState(o) === "refunded" ? "Refunded" : refundState(o) === "pending" ? "Refund pending" : cap(o.status),
      time: stamp.format(o.createdAt),
    })),
    ...lowStock.map((p) => ({
      id: `stock-${p._id.toString()}`,
      event: p.stock === 0 ? `${p.name} is out of stock` : `${p.name}: ${p.stock} left`,
      source: "Inventory" as const,
      status: p.stock === 0 ? "Out of stock" : "Low stock",
      time: "–",
    })),
  ];
  return { rows, lowStockCount };
}

/**
 * Admin-only. The role is re-checked against the database on every call, so this
 * is safe to call from any server component or action.
 */
export async function getDashboardData(): Promise<DashboardData> {
  const staff = await requireStaff("/admin");
  await connectDB();

  const now = new Date();
  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const maxDays = PERIOD_DAYS["90 days"];
  const since = new Date(todayMs - (2 * maxDays - 1) * DAY_MS);

  const [rows, work, activity] = await Promise.all([
    Order.aggregate<{ _id: { day: string; status: OrderStatus }; count: number; cents: number }>([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { day: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } }, status: "$status" },
          count: { $sum: 1 },
          cents: { $sum: "$totalCents" },
        },
      },
    ]),
    loadWork(),
    loadActivity(),
  ]);

  const totals: Totals = new Map(rows.map((r) => [`${r._id.day}|${r._id.status}`, { count: r.count, cents: r.cents }]));
  const periods = Object.fromEntries(
    DASHBOARD_PERIODS.map((p) => [p, build(totals, todayMs, PERIOD_DAYS[p])]),
  ) as DashboardData["periods"];

  return { periods, work, activity: activity.rows, lowStockCount: activity.lowStockCount, readOnly: staff.role === "demo" };
}
