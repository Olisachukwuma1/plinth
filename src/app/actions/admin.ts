"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminMutation } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { Order } from "@/models/order";

const orderIdSchema = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid order id");

/** Moves a paid order to shipped. Admin only, re-checked on every call. */
export async function markOrderShippedAction(orderId: string): Promise<{ ok: boolean; error?: string }> {
  const guard = await requireAdminMutation("/admin");
  if (!guard.ok) return { ok: false, error: guard.error };

  const parsed = orderIdSchema.safeParse(orderId);
  if (!parsed.success) return { ok: false, error: "Invalid order id" };

  await connectDB();
  // Only a paid order can move to shipped; anything else is left untouched.
  const result = await Order.updateOne({ _id: parsed.data, status: "paid" }, { $set: { status: "shipped" } });
  if (result.matchedCount === 0) return { ok: false, error: "Only paid orders can be marked as shipped" };

  revalidatePath("/admin");
  return { ok: true };
}
