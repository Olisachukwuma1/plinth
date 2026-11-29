import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: `About ${SITE_NAME}, a demo produce marketplace built to show a full-stack ecommerce setup.`,
};

export default function AboutPage() {
  return (
    <section className="mx-auto max-w-3xl px-(--space-gutter) py-(--space-section)">
      <h1 className="text-3xl font-semibold">About {SITE_NAME}</h1>
      <div className="text-muted-foreground mt-4 space-y-4">
        <p>
          {SITE_NAME} is a produce marketplace. Our team posts listings for grains, vegetables, fruit,
          tubers and spices, and customers browse the listings, fill a cart and check out.
        </p>
        <p>
          It is a portfolio project built end to end with Next.js, MongoDB, Auth.js and Stripe. Payments
          run in Stripe test mode, so nothing is ever charged and nothing is shipped.
        </p>
      </div>
    </section>
  );
}
