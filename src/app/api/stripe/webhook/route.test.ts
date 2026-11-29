import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { constructEvent, handleCheckoutPaid } = vi.hoisted(() => ({
  constructEvent: vi.fn(),
  handleCheckoutPaid: vi.fn(async () => "paid"),
}));

vi.mock("@/lib/stripe", () => ({ getStripe: () => ({ webhooks: { constructEvent } }) }));
vi.mock("@/lib/stripe-webhook", () => ({ handleCheckoutPaid, handleCheckoutExpired: vi.fn() }));

import { POST } from "./route";

const post = (headers: Record<string, string> = {}, body = '{"id":"evt_1"}') =>
  new NextRequest("http://localhost/api/stripe/webhook", { method: "POST", headers, body });

beforeEach(() => {
  constructEvent.mockReset();
  handleCheckoutPaid.mockClear();
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
});

describe("POST /api/stripe/webhook", () => {
  it("rejects a request without a signature header", async () => {
    const res = await POST(post());
    expect(res.status).toBe(400);
    expect(constructEvent).not.toHaveBeenCalled();
  });

  it("rejects an invalid signature and does not touch orders", async () => {
    constructEvent.mockImplementation(() => {
      throw new Error("bad signature");
    });
    const res = await POST(post({ "stripe-signature": "t=1,v1=bad" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Invalid signature" });
    expect(handleCheckoutPaid).not.toHaveBeenCalled();
  });

  it("verifies against the raw body and handles checkout.session.completed", async () => {
    constructEvent.mockReturnValue({ type: "checkout.session.completed", data: { object: { id: "cs_1" } } });
    const raw = '{"id":"evt_1","spacing":  "kept"}';
    const res = await POST(post({ "stripe-signature": "t=1,v1=ok" }, raw));

    expect(res.status).toBe(200);
    expect(constructEvent).toHaveBeenCalledWith(raw, "t=1,v1=ok", "whsec_test");
    expect(handleCheckoutPaid).toHaveBeenCalledTimes(1);
  });

  it("returns 500 when the handler fails so Stripe retries", async () => {
    constructEvent.mockReturnValue({ type: "checkout.session.completed", data: { object: {} } });
    handleCheckoutPaid.mockRejectedValueOnce(new Error("db down"));
    const res = await POST(post({ "stripe-signature": "t=1,v1=ok" }));
    expect(res.status).toBe(500);
  });
});
