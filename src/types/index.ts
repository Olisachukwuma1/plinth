/** "demo" can sign in and view the admin area, but every admin mutation is refused on the server. */
export type UserRole = "user" | "admin" | "demo";

export const ORDER_STATUSES = ["pending", "paid", "shipped", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Why an order was cancelled. out_of_stock orders are refunded in full automatically. */
export const ORDER_CANCEL_REASONS = ["out_of_stock", "expired"] as const;
export type OrderCancelReason = (typeof ORDER_CANCEL_REASONS)[number];

/** How a listing is sold. Price is per one unit, and stock counts units. */
export const PRODUCE_UNITS = ["kg", "bag", "crate", "bunch", "piece"] as const;
export type ProduceUnit = (typeof PRODUCE_UNITS)[number];

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ShippingAddress {
  name: string;
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  /** Price per unit in integer cents, snapshotted at purchase time. */
  priceCents: number;
  qty: number;
  /** Unit and its label (for example "50 kg bag") as sold, snapshotted at purchase time. */
  unit?: ProduceUnit;
  unitLabel?: string;
}

/** Plain, serialisable product shape returned by the API and used by pages. */
export interface ProductDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  category: string;
  images: string[];
  stock: number;
  rating: number;
  featured: boolean;
  specs: ProductSpec[];
  unit: ProduceUnit;
  unitLabel: string;
  origin: string;
  /** ISO date string, or null when unknown. */
  harvestDate: string | null;
  organic: boolean;
  minOrderQty: number;
  inSeason: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/** One trusted cart line. Every value comes from the database, never the client. */
export interface ValidatedCartItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  priceCents: number;
  qty: number;
  lineTotalCents: number;
  /** Units currently in stock. */
  stock: number;
  /** True when the requested quantity was reduced to the available stock. */
  adjusted: boolean;
  unit: ProduceUnit;
  unitLabel: string;
  minOrderQty: number;
  /** True when qty is below minOrderQty. The server refuses to check out such a cart. */
  belowMinimum: boolean;
}

export interface UnavailableCartItem {
  productId: string;
  reason: "not_found" | "out_of_stock";
}

export interface ValidatedCart {
  items: ValidatedCartItem[];
  unavailable: UnavailableCartItem[];
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  freeShippingThresholdCents: number;
  freeShippingRemainingCents: number;
  qualifiesForFreeShipping: boolean;
  /** False when the cart is empty or any line is below its minimum order quantity. */
  canCheckout: boolean;
}

export interface OrderDTO {
  id: string;
  status: OrderStatus;
  totalCents: number;
  shippingCents: number;
  createdAt: string;
  items: OrderItem[];
  cancelReason?: OrderCancelReason;
  /** True once Stripe has confirmed a refund for this order. */
  refunded: boolean;
}
