export type UserRole = "user" | "admin";

export const ORDER_STATUSES = ["pending", "paid", "shipped", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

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
}

export interface OrderDTO {
  id: string;
  status: OrderStatus;
  totalCents: number;
  shippingCents: number;
  createdAt: string;
  items: OrderItem[];
}
