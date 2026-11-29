import { z } from "zod";

export const MAX_LINE_QTY = 99;

export const cartItemSchema = z.object({
  productId: z.string().regex(/^[a-f0-9]{24}$/i, "Invalid product id"),
  qty: z.number().int().min(1).max(MAX_LINE_QTY),
});

/** The request body is the array itself: [{ productId, qty }]. */
export const cartValidateSchema = z.array(cartItemSchema).max(50, "Too many items");

export type CartLineInput = z.infer<typeof cartItemSchema>;

/** Checkout needs at least one line. */
export const checkoutSchema = cartValidateSchema.min(1, "Your cart is empty");
