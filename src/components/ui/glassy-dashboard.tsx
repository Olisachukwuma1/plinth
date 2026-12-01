"use client";

import { useId, useState, type CSSProperties, type ReactNode, useEffect, useRef, type MouseEvent } from "react";

import { ArrowDownRight, ArrowRight, ArrowUpRight, Box, CircleDollarSign, Clock3, Download, Ellipsis, Filter, ListChecks, Search, ShoppingBag, TriangleAlert, Users, Zap, ArrowDownToLine, BarChart3, Bell, BriefcaseBusiness, ChevronRight, Command, LayoutDashboard, Moon, Package, Sun, TrendingUp, X } from "lucide-react";

import Link from "next/link";

import { SITE_NAME } from "@/lib/site";

import type { OrderStatus } from "@/types";

import { DASHBOARD_PERIODS, type ActivityRow, type DashboardData, type DashboardPeriod, type PeriodStats, type WorkItem } from "@/types/admin";

import { useGSAP } from "@gsap/react";

import { gsap } from "gsap";

import "@fontsource-variable/manrope";



/** Admin analytics workspace with four views and local CSV export.
 * All figures come from the `data` prop (real MongoDB data, loaded by an admin-only
 * server function). Use panelFrost (0–36px) for the main glass. */

export interface GlassyDashboardProps {
  data: DashboardData;
  /** Moves a paid order to shipped on the server. Resolves true on success. */
  onMarkShipped?: (orderId: string) => Promise<boolean>;
  /** Called when the user flips the theme toggle, so the app theme can follow. */
  onThemeChange?: (theme: "light" | "dark") => void;
  backgroundImage?: string;
  backgroundCredit?: { label: string; href: string };
  workspaceName?: string;
  panelFrost?: number;
  initialTheme?: "light" | "dark";
}

const defaultBackground = "/images/admin-bg.svg";

import { dashboardStyles } from "@/components/ui/glassy-dashboard-styles";

const periods = DASHBOARD_PERIODS;
type Period = DashboardPeriod;

type WorkStatus = OrderStatus;
const workStatuses: WorkStatus[] = ["pending", "paid", "shipped", "cancelled"];
const cap = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

const number = new Intl.NumberFormat("en-US");
const usdFull = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdShort = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });
/** Money arrives as integer cents. These format for display only. */
const usd = (cents: number) => usdFull.format(cents / 100);
const usdCompact = (cents: number) => usdShort.format(cents / 100);

type ChartTone = "coral" | "ink" | "teal" | "ochre";
type CountFormat = "number" | "usd" | "compact" | "percent";

const formatCount: Record< CountFormat, (value: number) => string> = {
  number: value => number.format(Math.round(value)),
  usd,
  compact: usdCompact,
  percent: value => `${value.toFixed(1)}%`,
};

function Counter({ value, format = "number" }: { value: number; format?: CountFormat }) {
  const text = formatCount[format](value);
  return <>
    <span data-gd-count={value} data-format={format} aria-hidden="true">{text}</span>
    <span className="gd-sr">{text}</span>
  </>;
}

function Legend({ entries }: { entries: { label: string; tone: ChartTone }[] }) {
  return <div className="gd-legend">{entries.map(({ label, tone }) => (
    <span key={label}><i data-tone={tone} aria-hidden="true" />{label}</span>
  ))}</div>;
}

type Stack = { label: string; lower: number; upper: number };

function StackChart({ items, labels, tones, format, title }: {
  items: Stack[];
  labels: [string, string];
  tones: [ChartTone, ChartTone];
  format: (value: number) => string;
  title: string;
}) {
  const [active, setActive] = useState< number | null>(null);
  const max = Math.max(1, ...items.map(item => item.lower + item.upper)) * 1.11;
  const selected = active === null ? undefined : items[active];

  return <figure className="gd-stack" aria-label={title}>
    <div className="gd-stack-meta">
      <Legend entries={labels.map((label, index) => ({ label, tone: tones[index] }))} />
      {selected && <span className="gd-chart-readout">{selected.label} · {format(selected.lower + selected.upper)}</span>}
    </div>
    <div className="gd-stack-plot" style={{ "--gd-series-count": items.length } as CSSProperties} onMouseLeave={() => setActive(null)}>
      {items.map((item, index) => (
        <button type="button" className="gd-stack-column" key={item.label}
          aria-label={`${item.label}: ${format(item.lower)} ${labels[0]}, ${format(item.upper)} ${labels[1]}`}
          aria-pressed={active === index}
          onFocus={() => setActive(index)} onBlur={() => setActive(null)}
          onMouseEnter={() => setActive(index)} onClick={() => setActive(index)}>
          <span className="gd-stack-track" aria-hidden="true">
            <span className="gd-stack-bar" style={{ height: `${(item.lower + item.upper) / max * 100}%` }}>
              <i data-tone={tones[1]} style={{ flexGrow: item.upper }} />
              <i data-tone={tones[0]} style={{ flexGrow: item.lower }} />
            </span>
          </span>
          <span className="gd-stack-label" aria-hidden="true">{item.label}</span>
        </button>
      ))}
    </div>
  </figure>;
}

type Point = [number, number];

function curve(points: Point[]) {
  return points.reduce((path, [x, y], index) => {
    if (index === 0) return `M ${x} ${y}`;
    const [previousX, previousY] = points[index - 1];
    const midpoint = (x + previousX) / 2;
    return `${path} C ${midpoint} ${previousY}, ${midpoint} ${y}, ${x} ${y}`;
  }, "");
}

function niceCeil(value: number) {
  const unit = 10 ** Math.floor(Math.log10(Math.max(value, 1))) / 2;
  return Math.ceil(value / unit) * unit;
}

function RevenueChart({ labels, revenue, refunds }: { labels: string[]; revenue: number[]; refunds: number[] }) {
  const fillId = `revenue-fill-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [active, setActive] = useState< number | null>(null);
  const plotHeight = 204;
  const width = 600;
  const max = niceCeil(Math.max(...revenue, ...refunds, 100) * 1.1);
  const points = (values: number[]): Point[] => values.map((value, index) => [
    index * width / Math.max(1, values.length - 1),
    plotHeight - value / max * plotHeight,
  ]);
  const revenuePoints = points(revenue);
  const refundPoints = points(refunds);
  const revenueLine = curve(revenuePoints);
  const last = (revenuePoints.length - 1) * width / Math.max(1, revenuePoints.length - 1);
  const point = active === null ? undefined : revenuePoints[active];
  const refundPoint = active === null ? undefined : refundPoints[active];
  const ticks = [max, max * .75, max * .5, max * .25, 0];
  const labelStep = Math.ceil(labels.length / 7);

  return <figure className="gd-revenue-chart" aria-label="Revenue and refunds by date">
    <div className="gd-revenue-main">
      <div className="gd-chart-y" aria-hidden="true">{ticks.map(value => <span key={value}>{value === 0 ? "0" : usdCompact(value)}</span>)}</div>
      <div className="gd-line-plot" onMouseLeave={() => setActive(null)}>
        <svg viewBox={`0 0 ${width} ${plotHeight}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
              <stop offset="0" stopColor="var(--gd-coral)" stopOpacity=".30" />
              <stop offset="1" stopColor="var(--gd-coral)" stopOpacity=".025" />
            </linearGradient>
          </defs>
          {ticks.map((tick, index) => <line className="gd-grid-line" key={tick} x1="0" x2={width} y1={plotHeight * index / 4} y2={plotHeight * index / 4} />)}
          <g className="gd-line-reveal">
            <path d={`${revenueLine} L ${last} ${plotHeight} H 0 Z`} fill={`url(#${fillId})`} />
            <path className="gd-chart-path" data-tone="coral" d={revenueLine} />
            <path className="gd-chart-path" data-tone="ink" d={curve(refundPoints)} />
          </g>
          {point && refundPoint && <g>
            <line className="gd-line-cursor" x1={point[0]} x2={point[0]} y1="0" y2={plotHeight} />
            <circle cx={point[0]} cy={point[1]} r="4" fill="var(--gd-coral)" />
            <circle cx={refundPoint[0]} cy={refundPoint[1]} r="4" fill="var(--gd-graph-ink)" />
          </g>}
        </svg>
        <div className="gd-chart-zones">
          {labels.map((label, index) => <button type="button" key={`${label}-${index}`}
            aria-label={`${label}, revenue ${usd(revenue[index])}, refunds ${usd(refunds[index])}`}
            aria-pressed={active === index}
            onFocus={() => setActive(index)} onBlur={() => setActive(null)}
            onMouseEnter={() => setActive(index)} onClick={() => setActive(index)} />)}
        </div>
        {active !== null && <div className="gd-line-tooltip" style={{ "--gd-tooltip-x": `${active / Math.max(1, labels.length - 1) * 100}%` } as CSSProperties}>
          <strong>{labels[active]}</strong>
          <span>Revenue <b>{usd(revenue[active])}</b></span>
          <span>Refunds <b>{usd(refunds[active])}</b></span>
        </div>}
      </div>
    </div>
    <div className="gd-chart-axis" aria-hidden="true">{labels.map((label, index) => <span key={`${label}-${index}`}>{index % labelStep === 0 ? label : ""}</span>)}</div>
  </figure>;
}

const statusLabels = ["Pending", "Paid", "Shipped", "Cancelled"];
const statusTones: ChartTone[] = ["ochre", "coral", "teal", "ink"];

/** Donut of order counts by status. */
function StatusChart({ counts }: { counts: number[] }) {
  const maskId = `gd-ring-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [active, setActive] = useState< number | null>(null);
  const total = counts.reduce((sum, value) => sum + value, 0);
  const mix = counts.map(value => total > 0 ? value / total * 100 : 0);
  return <div className="gd-device" aria-label="Orders by status">
    <div className="gd-device-ring">
      <svg viewBox="0 0 124 124" aria-hidden="true">
        <defs>
          <mask id={maskId}>
            <circle className="gd-donut-draw" cx="62" cy="62" r="47" fill="none" stroke="white" strokeWidth="15"
              pathLength="100" strokeDasharray="100 0" transform="rotate(-90 62 62)" />
          </mask>
        </defs>
        <circle cx="62" cy="62" r="47" fill="none" stroke="var(--gd-track)" strokeWidth="14" />
        <g mask={`url(#${maskId})`} transform="rotate(-90 62 62)">
          {mix.map((ratio, index) => <circle key={statusLabels[index]} cx="62" cy="62" r="47" pathLength="100"
            fill="none" strokeWidth="14" data-tone={statusTones[index]} className="gd-device-segment"
            data-muted={active !== null && index !== active}
            strokeDasharray={`${Math.max(0, ratio - (ratio > 1.1 && ratio < 100 ? 1.1 : 0))} 100`}
            strokeDashoffset={-mix.slice(0, index).reduce((sum, value) => sum + value, 0)} />)}
        </g>
      </svg>
      <div className="gd-device-total">
        <strong>{active === null ? <Counter value={total} /> : number.format(counts[active])}</strong>
        <span>{active === null ? "Orders" : statusLabels[active]}</span>
      </div>
    </div>
    <div className="gd-device-list">
      {mix.map((ratio, index) => (
        <button type="button" key={statusLabels[index]} aria-pressed={active === index}
          aria-label={`${statusLabels[index]}, ${counts[index]} orders`}
          onClick={() => setActive(active === index ? null : index)}>
          <span><i data-tone={statusTones[index]} aria-hidden="true" />{statusLabels[index]}</span>
          <span className="gd-mix-track" aria-hidden="true"><i className="gd-fill" data-tone={statusTones[index]} style={{ width: `${ratio}%` }} /></span>
          <strong>{Math.round(ratio)}%</strong>
        </button>
      ))}
    </div>
  </div>;
}

function Panel({ title, subtitle, action, className = "", children }: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return <section className={`gd-panel ${className}`} data-gd-enter>
    <header className="gd-panel-head">
      <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      {action}
    </header>
    {children}
  </section>;
}

type View = "command" | "trends" | "metrics" | "operations";

type MetricProps = {
  title: string;
  icon: ReactNode;
  value: number;
  format?: CountFormat;
  change?: string;
  detail?: string;
  tone?: "teal" | "coral";
};

function Metric({ title, icon, value, format, change, detail, tone }: MetricProps) {
  return <article className="gd-metric" data-tone={tone} data-gd-enter>
    <div className="gd-metric-head"><span>{title}</span><span className="gd-metric-icon" aria-hidden="true">{icon}</span></div>
    <strong className="gd-metric-value"><Counter value={value} format={format} /></strong>
    <div className="gd-metric-caption">
      {change && <span className="gd-delta" data-attention={tone === "coral"}>
        {change.startsWith("−") ? <ArrowDownRight aria-hidden="true" /> : <ArrowUpRight aria-hidden="true" />}{change}
      </span>}
      <span>{detail ?? "vs prior period"}</span>
    </div>
  </article>;
}

function Badge({ status }: { status: string }) {
  const color = status === "Paid" || status === "Shipped" ? "teal"
    : status === "Cancelled" || status === "Refunded" || status === "Refund pending" || status === "Low stock" || status === "Out of stock" ? "coral" : "ink";
  return <span className="gd-status" data-state={color}><i aria-hidden="true" />{status}</span>;
}

const activityStatuses = ["All statuses", "Paid", "Shipped", "Pending", "Cancelled", "Refunded", "Refund pending", "Low stock", "Out of stock"];

function Activity({ rows }: { rows: ActivityRow[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const show = rows.filter(item => [item.event, item.source, item.status].join(" ").toLowerCase().includes(query.trim().toLowerCase())
    && (status === "All statuses" || item.status === status));

  return <Panel title="Recent activity" subtitle="Latest orders and low-stock products" className="gd-activity" action={
    <div className="gd-table-tools">
      <label className="gd-search"><Search aria-hidden="true" /><input type="search" placeholder="Search activity" aria-label="Search activity" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label className="gd-filter"><Filter aria-hidden="true" /><select aria-label="Filter activity" value={status} onChange={event => setStatus(event.target.value)}>
        {activityStatuses.map(item => <option key={item}>{item}</option>)}
      </select></label>
    </div>
  }>
    <div className="gd-table-scroll">
      <table><thead><tr><th scope="col">Activity</th><th scope="col">Source</th><th scope="col">Status</th><th scope="col">Time</th></tr></thead>
        <tbody>{show.map(item => <tr key={item.id}><td>{item.event}</td><td>{item.source}</td><td><Badge status={item.status} /></td><td>{item.time}</td></tr>)}</tbody>
      </table>
    </div>
    {show.length === 0 && <p className="gd-empty" role="status">No matching activity.</p>}
  </Panel>;
}

function CommandView({ period, open, data }: { period: Period; open: (view: View) => void; data: DashboardData }) {
  const stats = data.periods[period];
  const week = data.periods["7 days"];
  const sources = [
    { label: "Paid", value: stats.streams.paidCents },
    { label: "Shipped", value: stats.streams.shippedCents },
    { label: "Pending", value: stats.streams.pendingCents },
  ];
  const [, paid, shipped] = stats.statusCounts;
  return <div className="gd-command-grid">
    <Panel title="Total revenue" className="gd-balance" action={<span className="gd-unit">USD</span>}>
      <div className="gd-balance-number"><Counter value={stats.revenueCents} format="usd" /></div>
      <div className="gd-balance-change"><span className="gd-delta"><ArrowUpRight aria-hidden="true" />{stats.revenueChange}</span><span>vs prior period</span></div>
      <div className="gd-balance-actions">
        <button type="button" className="gd-primary" onClick={() => open("trends")}>View trends <ArrowUpRight aria-hidden="true" /></button>
        <button type="button" className="gd-secondary" onClick={() => open("metrics")}>View metrics <ArrowRight aria-hidden="true" /></button>
      </div>
      <div className="gd-streams" aria-label="Order value by status">{sources.map(item => (
        <div key={item.label}><span>{item.label}</span><strong>{usd(item.value)}</strong></div>
      ))}</div>
    </Panel>
    <div className="gd-summary">
      <Metric title="Orders" icon={<ShoppingBag />} value={stats.orders} change={stats.orderChange} tone="teal" />
      <Metric title="Refunds" icon={<ArrowDownRight />} value={stats.refunds} change={stats.refundChange} tone="coral" />
      <Metric title="Waiting to ship" icon={<Package />} value={paid} detail="paid in this period" />
      <Metric title="Low stock" icon={<TriangleAlert />} value={data.lowStockCount} detail="products at 5 or fewer" />
    </div>
    <Panel title="Orders by day" subtitle="Sales and cancelled · last 7 days" className="gd-command-chart">
      <StackChart items={week.days.map((label, index) => ({ label, lower: week.salesCount[index], upper: week.cancelledCount[index] }))}
        labels={["Sales", "Cancelled"]} tones={["ink", "coral"]} format={number.format} title="Orders by day" />
    </Panel>
    <div className="gd-command-side">
      <Panel title="Fulfilment" className="gd-capacity">
        <div className="gd-capacity-track" role="meter" aria-label="Share of paid orders shipped" aria-valuenow={shipped} aria-valuemin={0} aria-valuemax={Math.max(1, paid + shipped)}>
          <span className="gd-fill" style={{ width: `${shipped / Math.max(1, paid + shipped) * 100}%` }} />
        </div>
        <div className="gd-capacity-label"><span><strong>{number.format(shipped)}</strong> shipped</span><span>{number.format(paid + shipped)} paid orders</span></div>
      </Panel>
      <Panel title="Orders to ship" subtitle="Paid orders waiting for you" className="gd-approvals">
        <div className="gd-approval-content"><span className="gd-list-icon"><Package aria-hidden="true" /></span>
          <div><strong>{number.format(paid)} to ship</strong><small>Open the order board</small></div>
          <button type="button" className="gd-icon-button" aria-label="Open the order board" onClick={() => open("operations")}><ArrowUpRight aria-hidden="true" /></button></div>
      </Panel>
    </div>
    <Activity rows={data.activity} />
  </div>;
}

function AnalyticsMetrics({ stats, trend }: { stats: PeriodStats; trend?: boolean }) {
  return <div className="gd-metric-grid">
    <Metric title="Revenue" icon={<CircleDollarSign />} value={stats.revenueCents} format="compact" change={stats.revenueChange} tone="teal" />
    {trend ? <>
      <Metric title="Refunded value" icon={<ArrowDownRight />} value={stats.refundCents} format="compact" detail="cancelled orders" />
      <Metric title="Orders" icon={<ShoppingBag />} value={stats.orders} change={stats.orderChange} />
      <Metric title="Average order" icon={<Box />} value={stats.avgOrderCents} format="usd" detail="per paid order" />
    </> : <>
      <Metric title="Orders" icon={<ShoppingBag />} value={stats.orders} change={stats.orderChange} />
      <Metric title="Refunds" icon={<ArrowDownRight />} value={stats.refunds} change={stats.refundChange} />
      <Metric title="Average order" icon={<Box />} value={stats.avgOrderCents} format="usd" detail="per paid order" />
    </>}
  </div>;
}

/** Groups daily values into at most `maxBars` columns so long periods stay readable. */
function bucketize(labels: string[], lower: number[], upper: number[], maxBars = 15): Stack[] {
  const size = Math.ceil(labels.length / maxBars);
  const out: Stack[] = [];
  for (let start = 0; start < labels.length; start += size) {
    let lo = 0;
    let up = 0;
    for (let i = start; i < Math.min(start + size, labels.length); i++) { lo += lower[i]; up += upper[i]; }
    out.push({ label: labels[start], lower: lo, upper: up });
  }
  return out;
}

function AnalyticsView({ period, type, data, download }: {
  period: Period;
  type: "trends" | "metrics";
  data: DashboardData;
  download: () => void;
}) {
  const stats = data.periods[period];
  const trend = type === "trends";
  return <div className="gd-analytics">
    <AnalyticsMetrics stats={stats} trend={trend} />
    <div className="gd-analytics-grid">
      <Panel title={trend ? "Revenue vs refunds" : "Revenue by status"}
        subtitle={trend ? "Daily revenue and cancelled order value across the selected period" : "Shipped and paid revenue across the selected period"}
        action={trend && <Legend entries={[{ label: "Revenue", tone: "coral" }, { label: "Refunds", tone: "ink" }]} />}>
        {trend ? <RevenueChart labels={stats.days} revenue={stats.revenue} refunds={stats.refundValue} />
          : <StackChart title="Revenue by status and date" labels={["Shipped", "Paid"]} tones={["ink", "coral"]} format={usd}
            items={bucketize(stats.days, stats.shippedRevenue, stats.paidRevenue)} />}
      </Panel>
      <Panel title="Orders by status" className="gd-device-panel">
        <StatusChart counts={stats.statusCounts} />
      </Panel>
    </div>
    {trend ? <Panel title="Reporting snapshot" className="gd-statement">
      <div className="gd-approval-content"><span className="gd-list-icon"><Clock3 aria-hidden="true" /></span>
        <div><strong>Revenue and refunds</strong><small>{period} · {stats.days[0]} to {stats.days.at(-1)}</small></div>
        <button type="button" className="gd-icon-button" aria-label="Download revenue and refunds CSV" onClick={download}><Download aria-hidden="true" /></button>
      </div>
    </Panel> : <Activity rows={data.activity} />}
  </div>;
}

const statusStyle: Record< WorkStatus, { icon: ReactNode; tone: "teal" | "coral" | "ochre" | "ink" }> = {
  pending: { icon: <Clock3 />, tone: "ochre" },
  paid: { icon: <ListChecks />, tone: "coral" },
  shipped: { icon: <Package />, tone: "teal" },
  cancelled: { icon: <TriangleAlert />, tone: "ink" },
};

function OperationsView({ work, inspect, data }: { work: WorkItem[]; inspect: (item: WorkItem) => void; data: DashboardData }) {
  const [filter, setFilter] = useState< WorkStatus | "All lanes">("All lanes");
  const toShip = work.filter(item => item.status === "paid").length;
  const customers = new Set(work.map(item => item.customer)).size;
  const lanes = filter === "All lanes" ? workStatuses : [filter];
  return <div className="gd-analytics">
    <div className="gd-metric-grid">
      <Metric title="Revenue" icon={<CircleDollarSign />} value={data.periods["90 days"].revenueCents} format="compact" detail="last 90 days" tone="teal" />
      <Metric title="Orders on the board" icon={<Zap />} value={work.length} detail="latest per status" />
      <Metric title="Waiting to ship" icon={<ListChecks />} value={toShip} detail="paid, not yet shipped" />
      <Metric title="Customers" icon={<Users />} value={customers} detail="represented on the board" />
    </div>
    <Panel title="Order board" subtitle="Move paid orders to shipped and review recent orders."
      className="gd-board" action={<label className="gd-filter"><Filter aria-hidden="true" />
        <select aria-label="Filter order lanes" value={filter} onChange={event => setFilter(event.target.value as WorkStatus | "All lanes")}>
          <option value="All lanes">All lanes</option>
          {workStatuses.map(status => <option key={status} value={status}>{cap(status)}</option>)}
        </select></label>}>
      <div className="gd-lanes" data-filtered={filter !== "All lanes"}>
        {lanes.map(lane => {
          const items = work.filter(item => item.status === lane);
          return <section className="gd-lane" key={lane} aria-label={cap(lane)}>
            <header><i data-tone={statusStyle[lane].tone} aria-hidden="true">{statusStyle[lane].icon}</i><h3>{cap(lane)}</h3><span>{items.length}</span></header>
            {items.map(item => <button className="gd-work-item" type="button" onClick={() => inspect(item)} key={item.id}>
              <span className="gd-work-titlerow"><strong>{item.name}</strong><Ellipsis aria-hidden="true" /></span>
              <span className="gd-work-detail">{item.description}</span>
              <span className="gd-work-meta"><span>{usd(item.totalCents)}</span><span>{item.timestamp}</span></span>
            </button>)}
            {items.length === 0 && <p className="gd-empty">No orders.</p>}
          </section>;
        })}
      </div>
    </Panel>
  </div>;
}

function useNavigationReducedMotion(motion: boolean) {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, []);
  return reduced || !motion;
}

gsap.registerPlugin(useGSAP);

const views = [
  { id: "command", label: "Command Center", short: "Command", icon: LayoutDashboard, description: "Revenue, orders, and what needs your attention.", prompt: "Show me what needs attention." },
  { id: "trends", label: "Trends", short: "Trends", icon: TrendingUp, description: "Compare revenue and refunds over time.", prompt: "How is revenue trending this month?" },
  { id: "metrics", label: "Metrics", short: "Metrics", icon: BarChart3, description: "Track orders, refunds, and the status mix.", prompt: "Show me orders by status." },
  { id: "operations", label: "Orders", short: "Orders", icon: BriefcaseBusiness, description: "Move paid orders to shipped and review recent orders.", prompt: "Which orders are waiting to ship?" },
] as const;

const routeOrder: View[] = views.map(view => view.id);

function routeFromHash(): View {
  if (typeof location === "undefined") return "command";
  const id = location.hash.slice(1);
  return routeOrder.find(view => view === id) ?? "command";
}

function saveCsv(filename: string, rows: (string | number)[][]) {
  // Text cells starting with = + - @ are prefixed so spreadsheets never run them as formulas.
  const safe = (cell: string | number) => {
    const text = String(cell);
    return typeof cell === "string" && /^[=+\-@]/.test(text) ? `'${text}` : text;
  };
  const csv = rows.map(row => row.map(cell => `"${safe(cell).replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function Dock({ active, side = false, select }: {
  active: View;
  side?: boolean;
  select: (view: View) => void;
}) {
  const nav = useRef< HTMLElement>(null);
  const marker = useRef< HTMLSpanElement>(null);

  useEffect(() => {
    const container = nav.current;
    const indicator = marker.current;
    if (!container || !indicator) return;
    const adjust = () => {
      const current = container.querySelector< HTMLElement>('[aria-current="page"]');
      if (!current) return;
      indicator.style.width = `${current.offsetWidth}px`;
      indicator.style.height = `${current.offsetHeight}px`;
      indicator.style.transform = `translate(${current.offsetLeft}px, ${current.offsetTop}px)`;
      indicator.dataset.ready = "true";
    };
    const observer = new ResizeObserver(adjust);
    observer.observe(container);
    container.querySelectorAll("a").forEach(link => observer.observe(link));
    adjust();
    return () => observer.disconnect();
  }, [active]);

  const onSelect = (event: MouseEvent< HTMLAnchorElement>, id: View) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    select(id);
  };

  return <nav ref={nav} className={side ? "gd-dock gd-dock-side" : "gd-dock gd-dock-bottom"}
    aria-label={side ? "Workspace shortcuts" : "Workspace views"}>
    <span ref={marker} className="gd-dock-indicator" aria-hidden="true" />
    {views.map(({ id, label, short, icon: Icon }) => (
      <a href={`#${id}`} key={id} aria-label={label} aria-current={active === id ? "page" : undefined} onClick={event => onSelect(event, id)}>
        <Icon aria-hidden="true" />
        <span className="gd-dock-text" aria-hidden="true">{label}</span>
        <span className="gd-dock-short" aria-hidden="true">{short}</span>
        {side && <span className="gd-dock-tip" aria-hidden="true">{label}</span>}
      </a>
    ))}
  </nav>;
}

function Dialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef< HTMLDialogElement>(null);
  const label = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.querySelector("input")?.focus();
  }, []);
  return <dialog className="gd-dialog" ref={ref} aria-labelledby={label} onClose={close}
    onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    <section className="gd-dialog-inner">
      <header><h2 id={label}>{title}</h2><button type="button" className="gd-icon-button" aria-label="Close dialog" onClick={() => ref.current?.close()}><X aria-hidden="true" /></button></header>
      {children}
    </section>
  </dialog>;
}

function QuickActions({ workspaceName, select, close }: { workspaceName: string; select: (view: View) => void; close: () => void }) {
  const [query, setQuery] = useState("");
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = views.filter(view => terms.every(term =>
    `${view.label} ${view.description} ${view.prompt}`.toLowerCase().includes(term)));
  return <Dialog title={"Search " + workspaceName} close={close}>
    <label className="gd-search gd-command-input"><Search aria-hidden="true" />
      <input type="search" aria-label="Find a dashboard view" placeholder="Find a view or report" value={query} onChange={event => setQuery(event.target.value)} />
    </label>
    <div className="gd-quick-list">
      {results.map(({ label, id, description, icon: Icon }) => <button key={id} type="button" onClick={() => { close(); select(id); }}>
        <Icon aria-hidden="true" /><div><strong>{label}</strong><small>{description}</small></div><ChevronRight aria-hidden="true" />
      </button>)}
      {results.length === 0 && <p className="gd-empty" role="status">No matching views.</p>}
    </div>
  </Dialog>;
}

type Modal = "search" | "notifications" | { itemId: string } | null;

function GlassyDashboard({
  data,
  onMarkShipped,
  onThemeChange,
  backgroundImage = defaultBackground,
  backgroundCredit,
  workspaceName = `${SITE_NAME} Admin`,
  panelFrost = 12,
  initialTheme = "light",
}: GlassyDashboardProps) {
  const [view, setView] = useState< View>(routeFromHash);
  const [active, setActive] = useState(view);
  const [period, setPeriod] = useState< Period>("30 days");
  const [theme, setTheme] = useState(initialTheme);
  useEffect(() => setTheme(initialTheme), [initialTheme]);
  const [modal, setModal] = useState< Modal>(null);
  const [work, setWork] = useState(data.work);
  // Server data is the source of truth: take it whenever the page is refreshed.
  useEffect(() => setWork(data.work), [data.work]);
  const [readNotices, setReadNotices] = useState(false);
  const root = useRef< HTMLDivElement>(null);
  const scrollArea = useRef< HTMLDivElement>(null);
  const content = useRef< HTMLDivElement>(null);
  const pending = useRef< View>(view);
  const exit = useRef< gsap.core.Tween | null>(null);
  const reduced = useNavigationReducedMotion(true);
  const { contextSafe } = useGSAP({ scope: root });

  const changeView = contextSafe((next: View) => {
    if (pending.current === next) return;
    pending.current = next;
    setActive(next);
    exit.current?.kill();
    if (reduced || !content.current) {
      setView(next);
      return;
    }
    if (next === view) {
      exit.current = gsap.to(content.current, { opacity: 1, filter: "blur(0px)", duration: .18, clearProps: "opacity,filter" });
      return;
    }
    exit.current = gsap.to(content.current, { opacity: 0, filter: "blur(8px)", duration: .14, ease: "power1.in", onComplete: () => setView(next) });
  });

  function selectView(next: View) {
    if (location.hash !== `#${next}`) history.pushState(null, "", `#${next}`);
    changeView(next);
  }

  useEffect(() => {
    const restore = () => changeView(routeFromHash());
    addEventListener("popstate", restore);
    addEventListener("hashchange", restore);
    return () => {
      removeEventListener("popstate", restore);
      removeEventListener("hashchange", restore);
    };
  }, [changeView]);

  useEffect(() => {
    scrollArea.current?.scrollTo({ top: 0 });
    if (root.current && root.current.getBoundingClientRect().top < -20) root.current.scrollIntoView({ block: "start" });
  }, [view]);

  useGSAP(() => {
    const layer = content.current;
    if (!layer) return;
    const counts = layer.querySelectorAll< HTMLElement>("[data-gd-count]");
    gsap.set(layer, { clearProps: "opacity,filter" });
    if (reduced) {
      counts.forEach(el => { el.textContent = formatCount[el.dataset.format as CountFormat](Number(el.dataset.gdCount)); });
      return;
    }
    const animate = gsap.timeline({ defaults: { ease: "power3.out" } });
    animate.fromTo(layer, { opacity: .55, filter: "blur(5px)" }, { opacity: 1, filter: "blur(0px)", clearProps: "opacity,filter", duration: .32 }, 0);
    animate.from("[data-gd-enter]", { y: 18, opacity: 0, stagger: .045, duration: .50, clearProps: "transform,opacity" }, .035);
    const bars = layer.querySelectorAll(".gd-stack-bar");
    const line = layer.querySelector(".gd-line-reveal");
    const ring = layer.querySelector(".gd-donut-draw");
    const meters = layer.querySelectorAll(".gd-fill");
    if (bars.length) animate.from(bars, { scaleY: 0, stagger: .034, duration: .46, clearProps: "transform" }, .17);
    if (line) animate.fromTo(line, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: .74, clearProps: "clipPath" }, .14);
    if (ring) animate.fromTo(ring, { attr: { "stroke-dasharray": "0 100" } },
      { attr: { "stroke-dasharray": "100 0" }, duration: .76 }, .16);
    if (meters.length) animate.from(meters, { scaleX: 0, duration: .58, stagger: .045, clearProps: "transform" }, .18);
    counts.forEach((el, index) => {
      const value = Number(el.dataset.gdCount);
      const format = formatCount[el.dataset.format as CountFormat];
      const counter = { value: 0 };
      animate.to(counter, { value, duration: .75, onUpdate: () => { el.textContent = format(counter.value); } }, .09 + index * .02);
    });
  }, { scope: content, dependencies: [view, period, reduced], revertOnUpdate: true });

  const current = views.find(item => item.id === view)!;
  const workItem = typeof modal === "object" && modal ? work.find(item => item.id === modal.itemId) : undefined;
  const reviewCount = work.filter(item => item.status === "paid").length;
  const close = () => setModal(null);
  const inspect = (item: WorkItem) => setModal({ itemId: item.id });
  const [shipError, setShipError] = useState<string | null>(null);
  const shipOrder = async (item: WorkItem) => {
    setShipError(null);
    const ok = onMarkShipped ? await onMarkShipped(item.id) : false;
    if (!ok) { setShipError("Could not mark this order as shipped."); return; }
    setWork(items => items.map(entry => entry.id === item.id ? { ...entry, status: "shipped" } : entry));
    close();
  };
  const changeTheme = (next: "light" | "dark") => { setTheme(next); onThemeChange?.(next); };
  const downloadReport = () => {
    const stats = data.periods[period];
    saveCsv(`${SITE_NAME.toLowerCase()}-trends-${period.replace(" ", "-")}.csv`, [
      ["Day", "Revenue (USD)", "Refunds (USD)"],
      ...stats.days.map((label, index) => [label, (stats.revenue[index] / 100).toFixed(2), (stats.refundValue[index] / 100).toFixed(2)]),
    ]);
  };
  const downloadWork = () => saveCsv(`${SITE_NAME.toLowerCase()}-orders.csv`, [
    ["ID", "Order", "Customer", "Total (USD)", "Status", "Time"],
    ...work.map(item => [item.id, item.name, item.customer, (item.totalCents / 100).toFixed(2), cap(item.status), item.timestamp]),
  ]);

  return <div className="gd-app" data-theme={theme} ref={root} style={{ "--gd-panel-frost": Math.max(0, Math.min(36, panelFrost)) + "px" } as CSSProperties}>
    <style>{dashboardStyles}</style>
    {/* eslint-disable-next-line @next/next/no-img-element -- fixed full-bleed decorative background from /public */}
    <img className="gd-background" src={backgroundImage} alt="" aria-hidden="true" fetchPriority="high" />
    <div className="gd-surround">
      <header className="gd-top">
        <div className="gd-brand"><span className="gd-logo" aria-hidden="true"><svg viewBox="0 0 28 28" fill="none"><path d="m5 22 7.4-16h3.2L23 22h-4l-5-11.4L9 22H5Z" fill="currentColor"/><path d="M10 18h8l1.4 3h-10.8l1.4-3Z" fill="currentColor"/></svg></span>
          <div><strong>{workspaceName}</strong><small>Admin</small></div></div>
        <button type="button" className="gd-ask" aria-label={"Search " + workspaceName + " views"} onClick={() => setModal("search")}>
          <span className="gd-orb" aria-hidden="true" /><span className="gd-prompt" key={view}>{current.prompt}</span><Search aria-hidden="true" className="gd-ask-search" />
        </button>
        <div className="gd-top-actions">
          <button title={theme === "light" ? "Switch to dark theme" : "Switch to light theme"} type="button" className="gd-icon-button"
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"} onClick={() => changeTheme(theme === "light" ? "dark" : "light")}>
            {theme === "light" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
          </button>
          <Link href="/admin/products" className="gd-icon-button" aria-label="Manage products" title="Manage products"><Package aria-hidden="true" /></Link>
          <button type="button" className="gd-icon-button gd-notices" aria-label="Notifications" onClick={() => { setReadNotices(true); setModal("notifications"); }}>
            <Bell aria-hidden="true" />{!readNotices && reviewCount > 0 && <i aria-hidden="true" />}
          </button>
        </div>
      </header>

      <div className="gd-stage-wrap">
        <Dock active={active} side select={selectView} />
        <main className="gd-stage">
          <div className="gd-stage-scroll" ref={scrollArea}>
            <header className="gd-view-head">
              <div>
                <h1>{current.label}</h1>
                <p>{current.description}</p>
              </div>
              <div className="gd-view-actions">
                {view !== "operations" && <div className="gd-period" role="group" aria-label="Reporting period">
                  {periods.map(item => <button type="button" key={item} aria-pressed={item === period} onClick={() => setPeriod(item)}>{item}</button>)}
                </div>}
                {(view === "operations" || view === "trends") && <button type="button" className="gd-primary gd-export" onClick={view === "operations" ? downloadWork : downloadReport}>
                  <ArrowDownToLine aria-hidden="true" />Export CSV
                </button>}
              </div>
            </header>
            {data.readOnly && <p className="gd-readonly" role="status">Read-only demo account: you can look around, but changes are disabled.</p>}
            <div className="gd-content" ref={content} key={view} data-view={view}>
              {view === "command" && <CommandView period={period} open={selectView} data={data} />}
              {(view === "trends" || view === "metrics") && <AnalyticsView period={period} type={view} data={data} download={downloadReport} />}
              {view === "operations" && <OperationsView work={work} inspect={inspect} data={data} />}
            </div>
          </div>
        </main>
        <Dock active={active} select={selectView} />
      </div>
      <footer className="gd-footer"><span>Live store data</span>{backgroundCredit &&
        <a href={backgroundCredit.href} target="_blank" rel="noreferrer">{backgroundCredit.label}<ArrowUpRight aria-hidden="true" /></a>}
      </footer>
    </div>

    {modal === "search" && <QuickActions workspaceName={workspaceName} select={selectView} close={close} />}
    {modal === "notifications" && <Dialog title="Notifications" close={close}>
      <div className="gd-quick-list">
        {work.filter(item => item.status === "paid").map(item => <button type="button" key={item.id}
          onClick={() => { selectView("operations"); inspect(item); }}>
          <Bell aria-hidden="true" /><div><strong>{item.name}</strong><small>{item.description}</small></div><ArrowRight aria-hidden="true" />
        </button>)}
        {reviewCount === 0 && <p className="gd-empty">No orders are waiting to ship.</p>}
      </div>
    </Dialog>}
    {workItem && <Dialog key={workItem.id} title={workItem.name} close={close}>
      <Badge status={workItem.refund === "refunded" ? "Refunded" : workItem.refund === "pending" ? "Refund pending" : cap(workItem.status)} />
      <p className="gd-work-dialog-description">{workItem.description}</p>
      <dl className="gd-work-facts">
        <div><dt>Customer</dt><dd>{workItem.customer}</dd></div>
        <div><dt>Total</dt><dd>{usd(workItem.totalCents)}</dd></div>
        <div><dt>Reference</dt><dd>#{workItem.id.slice(-8).toUpperCase()}</dd></div>
      </dl>
      {shipError && <p className="gd-empty" role="alert">{shipError}</p>}
      {workItem.status === "paid" && !data.readOnly && <button type="button" className="gd-primary" onClick={() => void shipOrder(workItem)}>Mark shipped <Command aria-hidden="true" /></button>}
    </Dialog>}
  </div>;
}

export { GlassyDashboard };

export default GlassyDashboard;
