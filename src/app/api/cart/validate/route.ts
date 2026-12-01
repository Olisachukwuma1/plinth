import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { jsonError, serverError, tooManyRequests, validationError } from "@/lib/api";
import { validateCart } from "@/lib/cart";
import { checkRateLimits, clientIp } from "@/lib/rate-limit";
import { cartValidateSchema } from "@/lib/validators/cart";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const limited = await checkRateLimits([["cartValidate", clientIp(req.headers)]]);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSeconds);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "Request body must be valid JSON");
  }

  const parsed = cartValidateSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  try {
    return NextResponse.json(await validateCart(parsed.data));
  } catch (err) {
    return serverError(err);
  }
}
