import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { checkRateLimits, authMock, findById, validateCart, createCheckout } = vi.hoisted(() => ({
  checkRateLimits: vi.fn(),
  authMock: vi.fn(),
  findById: vi.fn(),
  validateCart: vi.fn(),
  createCheckout: vi.fn(),
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimits,
  clientIp: () => "203.0.113.9",
}));
vi.mock("@/lib/auth", () => ({ auth: authMock }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("@/models/user", () => ({
  User: { findById: () => ({ select: () => ({ lean: () => findById() }) }) },
}));
vi.mock("@/lib/cart", () => ({ validateCart }));
vi.mock("@/lib/checkout", () => ({ createCheckout, CheckoutError: class extends Error {} }));

import { POST as signPost } from "@/app/api/admin/uploads/sign/route";
import { POST as checkoutPost } from "@/app/api/checkout/route";
import { POST as validatePost } from "@/app/api/cart/validate/route";

const ID = "64b64c9a1f0a4d3e5c8e1a01";
const req = (url: string, body: unknown) =>
  new NextRequest(`http://localhost${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const blocked = { ok: false, retryAfterSeconds: 37 };

beforeEach(() => {
  [checkRateLimits, authMock, findById, validateCart, createCheckout].forEach((m) => m.mockReset());
  checkRateLimits.mockResolvedValue({ ok: true });
});

describe("429 with Retry-After when a caller is over the limit", () => {
  it("/api/cart/validate", async () => {
    checkRateLimits.mockResolvedValue(blocked);
    const res = await validatePost(req("/api/cart/validate", [{ productId: ID, qty: 1 }]));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("37");
    expect(await res.json()).toMatchObject({ error: "Too many requests", details: { retryAfterSeconds: 37 } });
    expect(validateCart).not.toHaveBeenCalled(); // no database work once limited
    expect(checkRateLimits).toHaveBeenCalledWith([["cartValidate", "203.0.113.9"]]);
  });

  it("/api/checkout (keyed by the signed-in user)", async () => {
    authMock.mockResolvedValue({ user: { id: "u1", role: "user" } });
    checkRateLimits.mockResolvedValue(blocked);
    const res = await checkoutPost(req("/api/checkout", [{ productId: ID, qty: 1 }]));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("37");
    expect(createCheckout).not.toHaveBeenCalled(); // no order and no Stripe session
    expect(checkRateLimits).toHaveBeenCalledWith([["checkout", "user:u1"]]);
  });

  it("/api/admin/uploads/sign (keyed by the admin)", async () => {
    authMock.mockResolvedValue({ user: { id: "a1", role: "admin" } });
    findById.mockResolvedValue({ role: "admin" });
    checkRateLimits.mockResolvedValue(blocked);
    const res = await signPost(req("/api/admin/uploads/sign", { contentType: "image/png", size: 100 }));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("37");
    expect(checkRateLimits).toHaveBeenCalledWith([["uploadSign", "user:a1"]]);
  });

  it("an unauthenticated checkout is a 401, and does not spend a rate limit slot", async () => {
    authMock.mockResolvedValue(null);
    const res = await checkoutPost(req("/api/checkout", [{ productId: ID, qty: 1 }]));
    expect(res.status).toBe(401);
    expect(checkRateLimits).not.toHaveBeenCalled();
  });

  it("under the limit, requests carry on as normal", async () => {
    validateCart.mockResolvedValue({ items: [], unavailable: [] });
    const res = await validatePost(req("/api/cart/validate", [{ productId: ID, qty: 1 }]));
    expect(res.status).toBe(200);
    expect(res.headers.get("Retry-After")).toBeNull();
  });
});
