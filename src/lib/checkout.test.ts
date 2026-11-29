import { beforeEach, describe, expect, it, vi } from "vitest";

const { find, orderCreate, orderUpdate, sessionCreate } = vi.hoisted(() => ({
  find: vi.fn(),
  orderCreate: vi.fn(),
  orderUpdate: vi.fn(),
  sessionCreate: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("@/models/product", () => ({
  Product: { find: (...args: unknown[]) => ({ select: () => ({ lean: () => find(...args) }) }) },
}));
vi.mock("@/models/order", () => ({ Order: { create: orderCreate, updateOne: orderUpdate } }));
vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({ checkout: { sessions: { create: sessionCreate } } }),
  appUrl: () => "http://localhost:3000",
}));

import { CheckoutError, createCheckout } from "@/lib/checkout";

const ID_A = "64b64c9a1f0a4d3e5c8e1a01";
const user = { id: "64b64c9a1f0a4d3e5c8e1f01", email: "buyer@example.com" };

const product = (minOrderQty: number, stock = 50) => ({
  _id: { toString: () => ID_A },
  slug: "yellow-maize",
  name: "Yellow Maize",
  priceCents: 5500,
  stock,
  images: ["/images/placeholder.svg"],
  unit: "bag",
  unitLabel: "50 kg bag",
  minOrderQty,
});

beforeEach(() => {
  find.mockReset();
  orderCreate.mockReset().mockResolvedValue({ _id: { toString: () => "64b64c9a1f0a4d3e5c8e1b09" } });
  orderUpdate.mockReset();
  sessionCreate.mockReset().mockResolvedValue({ id: "cs_test_1", url: "https://checkout.stripe.test/cs_test_1" });
});

describe("createCheckout", () => {
  it("rejects a quantity below the minimum order on the server, before anything is created", async () => {
    find.mockResolvedValue([product(2)]);

    const err = await createCheckout(user, [{ productId: ID_A, qty: 1 }]).catch((e: unknown) => e);

    expect(err).toBeInstanceOf(CheckoutError);
    expect((err as CheckoutError).status).toBe(422);
    expect((err as CheckoutError).details).toEqual({
      belowMinimum: [{ productId: ID_A, name: "Yellow Maize", qty: 1, minOrderQty: 2 }],
    });
    expect(orderCreate).not.toHaveBeenCalled();
    expect(sessionCreate).not.toHaveBeenCalled();
  });

  it("accepts the minimum, snapshots unit and label on the order and prices from the database", async () => {
    find.mockResolvedValue([product(2)]);

    const result = await createCheckout(user, [{ productId: ID_A, qty: 2 }]);

    expect(result.url).toContain("cs_test_1");
    expect(orderCreate.mock.calls[0][0].items).toEqual([
      { productId: ID_A, name: "Yellow Maize", priceCents: 5500, qty: 2, unit: "bag", unitLabel: "50 kg bag" },
    ]);
    const line = sessionCreate.mock.calls[0][0].line_items[0];
    expect(line.price_data.unit_amount).toBe(5500);
    expect(line.price_data.product_data.name).toBe("Yellow Maize (50 kg bag)");
  });
});
