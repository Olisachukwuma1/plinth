import { describe, expect, it } from "vitest";
import { checkoutSuccessQuerySchema } from "@/lib/validators/checkout";

describe("checkoutSuccessQuerySchema", () => {
  it("accepts a Stripe Checkout Session id", () => {
    expect(checkoutSuccessQuerySchema.safeParse({ session_id: "cs_test_a1B2c3D4e5" }).success).toBe(true);
  });

  it("rejects missing, malformed, repeated and oversized values", () => {
    expect(checkoutSuccessQuerySchema.safeParse({}).success).toBe(false);
    expect(checkoutSuccessQuerySchema.safeParse({ session_id: "pi_123" }).success).toBe(false);
    expect(checkoutSuccessQuerySchema.safeParse({ session_id: "cs_test_a b" }).success).toBe(false);
    expect(checkoutSuccessQuerySchema.safeParse({ session_id: ["cs_test_a", "cs_test_b"] }).success).toBe(false);
    expect(checkoutSuccessQuerySchema.safeParse({ session_id: "cs_test_" + "a".repeat(300) }).success).toBe(false);
  });
});
