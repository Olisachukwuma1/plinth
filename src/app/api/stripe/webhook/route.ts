import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { jsonError, serverError } from "@/lib/api";
import { getStripe } from "@/lib/stripe";
import { handleCheckoutExpired, handleCheckoutPaid } from "@/lib/stripe-webhook";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return jsonError(500, "Webhook is not configured");

  const signature = req.headers.get("stripe-signature");
  if (!signature) return jsonError(400, "Missing stripe-signature header");

  // The raw body is required for signature verification. Do not parse it as JSON first.
  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret);
  } catch {
    return jsonError(400, "Invalid signature");
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await handleCheckoutPaid(event.data.object);
        break;
      case "checkout.session.expired":
        await handleCheckoutExpired(event.data.object);
        break;
      default:
        break;
    }
  } catch (err) {
    // A 500 makes Stripe retry; the handlers are idempotent so retries are safe.
    return serverError(err);
  }
  return NextResponse.json({ received: true });
}
