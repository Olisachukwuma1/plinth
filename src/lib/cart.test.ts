import { beforeEach, describe, expect, it, vi } from "vitest";

const { find } = vi.hoisted(() => ({ find: vi.fn() }));

vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("@/models/product", () => ({
  Product: { find: (...args: unknown[]) => ({ select: () => ({ lean: () => find(...args) }) }) },
}));

import { validateCart } from "@/lib/cart";
import { cartValidateSchema, checkoutSchema } from "@/lib/validators/cart";

const ID_A = "64b64c9a1f0a4d3e5c8e1a01";
const ID_B = "64b64c9a1f0a4d3e5c8e1a02";
const ID_C = "64b64c9a1f0a4d3e5c8e1a03";

const product = (id: string, priceCents: number, stock: number) => ({
  _id: { toString: () => id },
  slug: `product-${id.slice(-2)}`,
  name: `Product ${id.slice(-2)}`,
  priceCents,
  stock,
  images: ["/images/placeholder.svg"],
});

describe("cart validation", () => {
  beforeEach(() => find.mockReset());

  it("strips client-supplied prices and totals at the schema", () => {
    const parsed = cartValidateSchema.parse([
      { productId: ID_A, qty: 1, priceCents: 1, price: 0.01, totalCents: 1 },
    ]);
    expect(parsed).toEqual([{ productId: ID_A, qty: 1 }]);
  });

  it("prices every line from the database, ignoring what the client sent", async () => {
    find.mockResolvedValue([product(ID_A, 2500, 10)]);
    // The client lies about the price: it must not reach validateCart.
    const lines = cartValidateSchema.parse([{ productId: ID_A, qty: 2, priceCents: 1 }]);
    const cart = await validateCart(lines);

    expect(cart.items).toHaveLength(1);
    expect(cart.items[0].priceCents).toBe(2500);
    expect(cart.items[0].lineTotalCents).toBe(5000);
    expect(cart.subtotalCents).toBe(5000);
  });

  it("merges duplicate lines and clamps quantity to stock", async () => {
    find.mockResolvedValue([product(ID_A, 1000, 3)]);
    const cart = await validateCart([
      { productId: ID_A, qty: 2 },
      { productId: ID_A, qty: 5 },
    ]);
    expect(cart.items[0].qty).toBe(3);
    expect(cart.items[0].adjusted).toBe(true);
    expect(cart.subtotalCents).toBe(3000);
  });

  it("reports unknown and out-of-stock products as unavailable", async () => {
    find.mockResolvedValue([product(ID_B, 1500, 0)]);
    const cart = await validateCart([
      { productId: ID_B, qty: 1 },
      { productId: ID_C, qty: 1 },
    ]);
    expect(cart.items).toEqual([]);
    expect(cart.unavailable).toEqual([
      { productId: ID_B, reason: "out_of_stock" },
      { productId: ID_C, reason: "not_found" },
    ]);
    expect(cart.totalCents).toBe(0);
  });

  it("does not query the database for an empty cart", async () => {
    const cart = await validateCart([]);
    expect(find).not.toHaveBeenCalled();
    expect(cart.totalCents).toBe(0);
  });

  it("rejects malformed ids, bad quantities and empty checkouts", () => {
    expect(cartValidateSchema.safeParse([{ productId: "nope", qty: 1 }]).success).toBe(false);
    expect(cartValidateSchema.safeParse([{ productId: ID_A, qty: 0 }]).success).toBe(false);
    expect(cartValidateSchema.safeParse([{ productId: ID_A, qty: 1.5 }]).success).toBe(false);
    expect(cartValidateSchema.safeParse([{ productId: ID_A, qty: 100 }]).success).toBe(false);
    expect(checkoutSchema.safeParse([]).success).toBe(false);
  });
});
