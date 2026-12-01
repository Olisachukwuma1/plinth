import { z } from "zod";

/** Query string of /checkout/success: Stripe's Checkout Session id, e.g. cs_test_a1B2c3. */
export const checkoutSuccessQuerySchema = z.object({
  session_id: z
    .string()
    .max(200)
    .regex(/^cs_(test|live)_[A-Za-z0-9_]+$/, "Invalid session id"),
});
