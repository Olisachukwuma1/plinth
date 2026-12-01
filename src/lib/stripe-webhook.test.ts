import mongoose from "mongoose";
import type Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";

type FakeOrder = {
  status: "pending" | "paid" | "cancelled";
  stripeSessionId: string;
  totalCents: number;
  items: { productId: string; qty: number }[];
  paymentIntentId?: string;
  cancelReason?: string;
  stripeRefundId?: string;
  refundedAt?: Date;
  shippingAddress?: unknown;
};
type FakeProduct = { stock: number };
type FakeSession = { undo: (() => void)[] };
type Filter = Record<string, unknown> & { _id?: unknown; stock?: { $gte?: number }; stripeRefundId?: { $exists?: boolean } };
type Opts = { session?: FakeSession } | undefined;

const { orders, products, refundCreate } = vi.hoisted(() => ({
  orders: new Map<string, FakeOrder>(),
  products: new Map<string, FakeProduct>(),
  refundCreate: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("@/lib/stripe", () => ({ getStripe: () => ({ refunds: { create: refundCreate } }) }));

// In-memory stand-ins for the collections. Conditional updates only match when the filter matches
// the stored document, exactly like MongoDB, and writes made inside a "transaction" can be undone.
vi.mock("@/models/order", () => ({
  Order: {
    findOneAndUpdate: vi.fn(async (filter: Filter, update: { $set: Record<string, unknown> }, opts: Opts) => {
      const order = orders.get(String(filter._id));
      if (
        !order ||
        order.status !== filter.status ||
        order.stripeSessionId !== filter.stripeSessionId ||
        order.totalCents !== filter.totalCents
      ) {
        return null;
      }
      const before = { ...order } as Record<string, unknown>;
      const target = order as Record<string, unknown>;
      Object.assign(target, update.$set);
      opts?.session?.undo.push(() => {
        for (const key of Object.keys(update.$set)) {
          if (key in before) target[key] = before[key];
          else delete target[key];
        }
      });
      return order;
    }),
    findById: vi.fn((id: string) => ({
      select: () => ({ lean: async () => (orders.has(String(id)) ? { ...orders.get(String(id)) } : null) }),
    })),
    updateOne: vi.fn(async (filter: Filter, update: { $set: Record<string, unknown> }) => {
      const order = orders.get(String(filter._id));
      if (!order) return { matchedCount: 0 };
      if (filter.stripeRefundId?.$exists === false && order.stripeRefundId) return { matchedCount: 0 };
      Object.assign(order, update.$set);
      return { matchedCount: 1 };
    }),
  },
}));
vi.mock("@/models/product", () => ({
  Product: {
    updateOne: vi.fn(async (filter: Filter, update: { $inc: { stock: number } }, opts: Opts) => {
      const product = products.get(String(filter._id));
      if (!product || product.stock < (filter.stock?.$gte ?? 0)) return { modifiedCount: 0 };
      const delta = update.$inc.stock;
      product.stock += delta;
      opts?.session?.undo.push(() => {
        product.stock -= delta;
      });
      return { modifiedCount: 1 };
    }),
  },
}));

import { handleCheckoutExpired, handleCheckoutPaid } from "@/lib/stripe-webhook";

const ORDER_A = "64b64c9a1f0a4d3e5c8e1b01";
const ORDER_B = "64b64c9a1f0a4d3e5c8e1b02";
const P1 = "64b64c9a1f0a4d3e5c8e1a01";
const P2 = "64b64c9a1f0a4d3e5c8e1a02";

const addOrder = (id: string, items: FakeOrder["items"], totalCents = 5800) =>
  orders.set(id, { status: "pending", stripeSessionId: `cs_test_${id}`, totalCents, items });

const session = (orderId: string, over: Partial<Stripe.Checkout.Session> = {}) =>
  ({
    id: `cs_test_${orderId}`,
    payment_status: "paid",
    amount_total: 5800,
    payment_intent: `pi_${orderId}`,
    metadata: { orderId },
    collected_information: null,
    ...over,
  }) as unknown as Stripe.Checkout.Session;

beforeEach(() => {
  orders.clear();
  products.clear();
  products.set(P1, { stock: 5 });
  products.set(P2, { stock: 5 });
  refundCreate.mockReset().mockImplementation(async (_params: unknown, opts: { idempotencyKey: string }) => ({
    id: `re_${opts.idempotencyKey}`,
  }));
  // A fake Mongo session: if the callback throws, every write made in it is undone.
  vi.spyOn(mongoose, "startSession").mockImplementation(async () => {
    const s = {
      undo: [] as (() => void)[],
      withTransaction: async (fn: () => Promise<void>) => {
        s.undo = [];
        try {
          await fn();
        } catch (err) {
          for (const undo of s.undo.reverse()) undo();
          throw err;
        }
      },
      endSession: async () => undefined,
    };
    return s as never;
  });
});

describe("fulfilling an order with enough stock", () => {
  it("marks it paid, records the payment intent and decrements stock once", async () => {
    addOrder(ORDER_A, [{ productId: P1, qty: 2 }]);

    expect(await handleCheckoutPaid(session(ORDER_A))).toBe("paid");
    expect(orders.get(ORDER_A)).toMatchObject({ status: "paid", paymentIntentId: `pi_${ORDER_A}` });
    expect(products.get(P1)?.stock).toBe(3);
    expect(refundCreate).not.toHaveBeenCalled();
  });

  it("is idempotent: a replayed event changes neither the order nor the stock", async () => {
    addOrder(ORDER_A, [{ productId: P1, qty: 2 }]);
    await handleCheckoutPaid(session(ORDER_A));

    expect(await handleCheckoutPaid(session(ORDER_A))).toBe("ignored");
    expect(await handleCheckoutPaid(session(ORDER_A))).toBe("ignored");
    expect(products.get(P1)?.stock).toBe(3);
    expect(refundCreate).not.toHaveBeenCalled();
  });
});

describe("stock runs out before payment completes", () => {
  it("cancels the order, records the reason and refunds the payment in full", async () => {
    products.set(P1, { stock: 1 });
    addOrder(ORDER_A, [{ productId: P1, qty: 2 }]);

    expect(await handleCheckoutPaid(session(ORDER_A))).toBe("refunded");

    expect(orders.get(ORDER_A)).toMatchObject({
      status: "cancelled",
      cancelReason: "out_of_stock",
      paymentIntentId: `pi_${ORDER_A}`,
      stripeRefundId: `re_refund-out-of-stock-${ORDER_A}`,
    });
    expect(orders.get(ORDER_A)?.refundedAt).toBeInstanceOf(Date);
    expect(products.get(P1)?.stock).toBe(1); // untouched: nothing was sold
    expect(refundCreate).toHaveBeenCalledTimes(1);
    expect(refundCreate.mock.calls[0][0]).toMatchObject({ payment_intent: `pi_${ORDER_A}` });
    expect(refundCreate.mock.calls[0][0]).not.toHaveProperty("amount"); // full refund
  });

  it("two orders racing for the last unit: one is fulfilled, the other is refunded", async () => {
    products.set(P1, { stock: 1 });
    addOrder(ORDER_A, [{ productId: P1, qty: 1 }]);
    addOrder(ORDER_B, [{ productId: P1, qty: 1 }]);

    const results = await Promise.all([handleCheckoutPaid(session(ORDER_A)), handleCheckoutPaid(session(ORDER_B))]);

    expect([...results].sort()).toEqual(["paid", "refunded"]);
    const statuses = [orders.get(ORDER_A)?.status, orders.get(ORDER_B)?.status].sort();
    expect(statuses).toEqual(["cancelled", "paid"]);
    expect(products.get(P1)?.stock).toBe(0); // sold exactly once, never negative
    expect(refundCreate).toHaveBeenCalledTimes(1);

    const loser = orders.get(ORDER_A)?.status === "cancelled" ? ORDER_A : ORDER_B;
    expect(refundCreate.mock.calls[0][0]).toMatchObject({ payment_intent: `pi_${loser}` });
    expect(orders.get(loser)).toMatchObject({ cancelReason: "out_of_stock" });
    expect(orders.get(loser)?.stripeRefundId).toBeTruthy();
  });

  it("rolls back earlier items when a later item is short, so no stock is lost", async () => {
    products.set(P1, { stock: 5 });
    products.set(P2, { stock: 0 });
    addOrder(ORDER_A, [
      { productId: P1, qty: 2 },
      { productId: P2, qty: 1 },
    ]);

    expect(await handleCheckoutPaid(session(ORDER_A))).toBe("refunded");
    expect(products.get(P1)?.stock).toBe(5); // the first decrement was undone
    expect(orders.get(ORDER_A)?.status).toBe("cancelled");
  });

  it("refunds when a listed product no longer exists", async () => {
    products.delete(P1);
    addOrder(ORDER_A, [{ productId: P1, qty: 1 }]);
    expect(await handleCheckoutPaid(session(ORDER_A))).toBe("refunded");
  });
});

describe("replays of the refunded case", () => {
  it("change nothing: no second refund, no stock movement, same order", async () => {
    products.set(P1, { stock: 1 });
    addOrder(ORDER_A, [{ productId: P1, qty: 2 }]);
    await handleCheckoutPaid(session(ORDER_A));
    const snapshot = JSON.stringify(orders.get(ORDER_A));

    expect(await handleCheckoutPaid(session(ORDER_A))).toBe("ignored");
    expect(await handleCheckoutPaid(session(ORDER_A))).toBe("ignored");
    // Even if stock is restocked meanwhile, a replay must not fulfil the cancelled order.
    products.set(P1, { stock: 10 });
    expect(await handleCheckoutPaid(session(ORDER_A))).toBe("ignored");

    expect(refundCreate).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(orders.get(ORDER_A))).toBe(snapshot);
    expect(products.get(P1)?.stock).toBe(10);
  });

  it("finishes an interrupted refund on retry, once, with the same idempotency key", async () => {
    products.set(P1, { stock: 1 });
    addOrder(ORDER_A, [{ productId: P1, qty: 2 }]);
    refundCreate.mockRejectedValueOnce(new Error("stripe is down"));

    await expect(handleCheckoutPaid(session(ORDER_A))).rejects.toThrow("stripe is down");
    expect(orders.get(ORDER_A)).toMatchObject({ status: "cancelled", cancelReason: "out_of_stock" });
    expect(orders.get(ORDER_A)?.stripeRefundId).toBeUndefined();

    expect(await handleCheckoutPaid(session(ORDER_A))).toBe("refunded"); // Stripe retries the webhook
    expect(orders.get(ORDER_A)?.stripeRefundId).toBeTruthy();
    expect(products.get(P1)?.stock).toBe(1);

    expect(refundCreate).toHaveBeenCalledTimes(2);
    expect(refundCreate.mock.calls[0][1]).toEqual(refundCreate.mock.calls[1][1]); // same key: Stripe dedupes
    expect(await handleCheckoutPaid(session(ORDER_A))).toBe("ignored");
    expect(refundCreate).toHaveBeenCalledTimes(2);
  });
});

describe("events that must be ignored", () => {
  beforeEach(() => addOrder(ORDER_A, [{ productId: P1, qty: 1 }]));

  it.each([
    ["an unpaid session", () => session(ORDER_A, { payment_status: "unpaid" })],
    ["a payment of a different amount", () => session(ORDER_A, { amount_total: 100 })],
    ["a session from a different checkout", () => session(ORDER_A, { id: "cs_test_other" })],
    ["a missing order id", () => session(ORDER_A, { metadata: {} })],
    ["an invalid order id", () => session(ORDER_A, { metadata: { orderId: "not-an-id" } })],
    ["an unknown order", () => session(ORDER_B)],
  ])("%s", async (_label, make) => {
    expect(await handleCheckoutPaid(make())).toBe("ignored");
    expect(orders.get(ORDER_A)?.status).toBe("pending");
    expect(products.get(P1)?.stock).toBe(5);
    expect(refundCreate).not.toHaveBeenCalled();
  });

  it("a mismatched amount never triggers a refund even when stock is short", async () => {
    products.set(P1, { stock: 0 });
    expect(await handleCheckoutPaid(session(ORDER_A, { amount_total: 100 }))).toBe("ignored");
    expect(refundCreate).not.toHaveBeenCalled();
  });
});

describe("handleCheckoutExpired", () => {
  it("cancels a pending order as expired, without refunding, and replays change nothing", async () => {
    addOrder(ORDER_A, [{ productId: P1, qty: 1 }]);
    await handleCheckoutExpired(session(ORDER_A));
    expect(orders.get(ORDER_A)).toMatchObject({ status: "cancelled", cancelReason: "expired" });

    await handleCheckoutExpired(session(ORDER_A));
    expect(refundCreate).not.toHaveBeenCalled();
    expect(products.get(P1)?.stock).toBe(5);
  });
});
