import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { jsonError, serverError, tooManyRequests, validationError } from "@/lib/api";
import { auth } from "@/lib/auth";
import { CheckoutError, createCheckout } from "@/lib/checkout";
import { checkRateLimits } from "@/lib/rate-limit";
import { checkoutSchema } from "@/lib/validators/cart";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return jsonError(401, "Sign in to check out");

  const limited = await checkRateLimits([["checkout", `user:${session.user.id}`]]);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSeconds);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "Request body must be valid JSON");
  }
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  try {
    return NextResponse.json(await createCheckout(session.user, parsed.data));
  } catch (err) {
    if (err instanceof CheckoutError) return jsonError(err.status, err.message, err.details);
    return serverError(err);
  }
}
