import Stripe from "stripe";
import { SITE_NAME } from "@/lib/site";
import { siteUrl } from "@/lib/site-url";

const globalForStripe = globalThis as typeof globalThis & { stripeClient?: Stripe };

/** Lazily creates the Stripe client. Refuses anything but a test-mode key. */
export function getStripe(): Stripe {
  if (globalForStripe.stripeClient) return globalForStripe.stripeClient;

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  if (!key.startsWith("sk_test_")) {
    throw new Error(`${SITE_NAME} runs in Stripe test mode only: use an sk_test_ key`);
  }
  globalForStripe.stripeClient = new Stripe(key);
  return globalForStripe.stripeClient;
}

/** Base URL for Stripe success and cancel redirects. See siteUrl for the fallback order. */
export const appUrl = siteUrl;
