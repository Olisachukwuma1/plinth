import { beforeEach, describe, expect, it, vi } from "vitest";

const { authMock, findUser, productCreate, productUpdate, productDelete, orderUpdate } = vi.hoisted(() => ({
  authMock: vi.fn(),
  findUser: vi.fn(),
  productCreate: vi.fn(),
  productUpdate: vi.fn(),
  productDelete: vi.fn(),
  orderUpdate: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`NEXT_REDIRECT:${to}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: authMock }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("@/models/user", () => ({
  User: { findById: () => ({ select: () => ({ lean: () => findUser() }) }) },
}));
vi.mock("@/models/product", () => ({
  Product: { create: productCreate, updateOne: productUpdate, deleteOne: productDelete },
}));
vi.mock("@/models/order", () => ({ Order: { updateOne: orderUpdate } }));

import { createProductAction, deleteProductAction, updateProductAction } from "@/app/actions/admin-products";
import { markOrderShippedAction } from "@/app/actions/admin";
import { READ_ONLY_MESSAGE } from "@/lib/auth-guard";

const ID = "64b64c9a1f0a4d3e5c8e1a01";

const form = (extra: Record<string, string> = {}) => {
  const fd = new FormData();
  const fields: Record<string, string> = {
    name: "Roma Tomatoes", slug: "", description: "Firm, meaty tomatoes picked ripe.", price: "18.00",
    category: "Vegetables", stock: "30", rating: "4.5", unit: "crate", unitLabel: "6 kg crate",
    origin: "Jos Plateau", harvestDate: "2026-01-02", minOrderQty: "1", images: "/images/placeholder.svg", specs: "Grade: A",
    ...extra,
  };
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};

const as = (role: string) => {
  authMock.mockResolvedValue({ user: { id: "u1", role } });
  findUser.mockResolvedValue({ role });
};

beforeEach(() => {
  [authMock, findUser, productCreate, productUpdate, productDelete, orderUpdate].forEach((m) => m.mockReset());
  productCreate.mockResolvedValue({});
  productUpdate.mockResolvedValue({ matchedCount: 1 });
  productDelete.mockResolvedValue({ deletedCount: 1 });
  orderUpdate.mockResolvedValue({ matchedCount: 1 });
});

describe("the demo role is refused on the server for every admin mutation", () => {
  beforeEach(() => as("demo"));

  it("create", async () => {
    const result = await createProductAction({}, form());
    expect(result).toMatchObject({ forbidden: true, error: READ_ONLY_MESSAGE });
    expect(productCreate).not.toHaveBeenCalled();
  });

  it("edit", async () => {
    const result = await updateProductAction({}, form({ id: ID }));
    expect(result).toMatchObject({ forbidden: true, error: READ_ONLY_MESSAGE });
    expect(productUpdate).not.toHaveBeenCalled();
  });

  it("delete", async () => {
    expect(await deleteProductAction(ID)).toEqual({ ok: false, error: READ_ONLY_MESSAGE });
    expect(productDelete).not.toHaveBeenCalled();
  });

  it("ship", async () => {
    expect(await markOrderShippedAction(ID)).toEqual({ ok: false, error: READ_ONLY_MESSAGE });
    expect(orderUpdate).not.toHaveBeenCalled();
  });

  it("is refused even with a perfectly valid request, so hiding the buttons is not what protects it", async () => {
    const result = await createProductAction({}, form({ name: "Valid Listing" }));
    expect(result.ok).toBeUndefined();
    expect(productCreate).not.toHaveBeenCalled();
  });
});

describe("an admin can still make changes", () => {
  beforeEach(() => as("admin"));

  it("create, delete and ship go through", async () => {
    expect(await createProductAction({}, form())).toMatchObject({ ok: true });
    expect(productCreate).toHaveBeenCalledTimes(1);
    expect(await deleteProductAction(ID)).toEqual({ ok: true });
    expect(await markOrderShippedAction(ID)).toEqual({ ok: true });
  });
});

describe("customers and visitors cannot reach any mutation", () => {
  it("a customer is redirected away and nothing is written", async () => {
    as("user");
    await expect(deleteProductAction(ID)).rejects.toThrow("NEXT_REDIRECT:/");
    await expect(markOrderShippedAction(ID)).rejects.toThrow("NEXT_REDIRECT:/");
    expect(productDelete).not.toHaveBeenCalled();
    expect(orderUpdate).not.toHaveBeenCalled();
  });

  it("a signed-out visitor is sent to log in", async () => {
    authMock.mockResolvedValue(null);
    await expect(createProductAction({}, form())).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(productCreate).not.toHaveBeenCalled();
  });
});
