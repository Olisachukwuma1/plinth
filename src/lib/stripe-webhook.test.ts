import mongoose from "mongoose";
import type Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";

type FakeOrder = {
  status: "pending" | "paid";
  stripeSessionId: string;
  totalCents: number;
  items: { productId: string; qty: number }[];
};

const ORDER_ID = "64b64c9a1f0a4d3e5c8e1b01";
const { orders, productUpdate } = vi.hoisted(() => ({
  orders: new Map<string, FakeOrder>(),
  productUpdate: vi.fn(async () => ({ modifiedCount: 1 })),
}));

vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));

// In-memory stand-in for the real collection. findOneAndUpdate only matches when the
// filter matches the stored order, exactly like MongoDB, so a second call finds nothing.
vi.mock("@/models/order", () => ({
  Order: {
    findOneAndUpdate: vi.fn(async (filter: Record<string, unknown>, update: { $set: Partial<FakeOrder> }) => {
      const order = orders.get(String(filter._id));
      if (
        !order ||
        order.status !== filter.status ||
        order.stripeSessionId !== filter.stripeSessionId ||
        order.totalCents !== filter.totalCents
      ) {
        return null;
      }
      Object.assign(order, update.$set);
      return order;
    }),
    findById: vi.fn((id: string) => ({
      select: () => ({ lean: async () => orders.get(id) ?? null }),
    })),
    updateOne: vi.fn(),
  },
}));
vi.mock("@/models/product", () => ({ Product: { updateOne: productUpdate } }));

import { handleCheckoutPaid } from "@/lib/stripe-webhook";

const session = (over: Partial<Stripe.Checkout.Session> = {}) =>
  ({
    id: "cs_test_123",
    payment_status: "paid",
    amount_total: 5800,
    metadata: { orderId: ORDER_ID },
    collected_information: null,
    ...over,
  }) as unknown as Stripe.Checkout.Session;

beforeEach(() => {
  productUpdate.mockClear();
  orders.clear();
  orders.set(ORDER_ID, {
    status: "pending",
    stripeSessionId: "cs_test_123",
    totalCents: 5800,
    items: [
      { productId: "64b64c9a1f0a4d3e5c8e1a01", qty: 2 },
      { productId: "64b64c9a1f0a4d3e5c8e1a02", qty: 1 },
    ],
  });
  // Run the transaction callback directly: only the handler's logic is under test.
  vi.spyOn(mongoose, "startSession").mockResolvedValue({
    withTransaction: async (fn: () => Promise<void>) => fn(),
    endSession: async () => undefined,
  } as never);
});

describe("handleCheckoutPaid", () => {
  it("marks a pending order paid and decrements stock once per item", async () => {
    expect(await handleCheckoutPaid(session())).toBe("paid");
    expect(orders.get(ORDER_ID)?.status).toBe("paid");
    expect(productUpdate).toHaveBeenCalledTimes(2);
  });

  it("is idempotent: a replayed event does not change the order or stock again", async () => {
    expect(await handleCheckoutPaid(session())).toBe("paid");
    productUpdate.mockClear();

    // Stripe retries, or the event is resent from the CLI.
    expect(await handleCheckoutPaid(session())).toBe("ignored");
    expect(await handleCheckoutPaid(session())).toBe("ignored");

    expect(orders.get(ORDER_ID)?.status).toBe("paid");
    expect(productUpdate).not.toHaveBeenCalled();
  });

  it("ignores sessions that are not paid yet", async () => {
    expect(await handleCheckoutPaid(session({ payment_status: "unpaid" }))).toBe("ignored");
    expect(orders.get(ORDER_ID)?.status).toBe("pending");
    expect(productUpdate).not.toHaveBeenCalled();
  });

  it("ignores a payment whose amount differs from the order total", async () => {
    expect(await handleCheckoutPaid(session({ amount_total: 100 }))).toBe("ignored");
    expect(orders.get(ORDER_ID)?.status).toBe("pending");
    expect(productUpdate).not.toHaveBeenCalled();
  });

  it("ignores a session from a different checkout", async () => {
    expect(await handleCheckoutPaid(session({ id: "cs_test_other" }))).toBe("ignored");
    expect(orders.get(ORDER_ID)?.status).toBe("pending");
  });

  it("ignores events with a missing or invalid order id", async () => {
    expect(await handleCheckoutPaid(session({ metadata: {} }))).toBe("ignored");
    expect(await handleCheckoutPaid(session({ metadata: { orderId: "not-an-id" } }))).toBe("ignored");
    expect(productUpdate).not.toHaveBeenCalled();
  });
});
