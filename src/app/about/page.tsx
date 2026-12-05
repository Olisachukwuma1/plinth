import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { CATEGORIES, type Category } from "@/lib/categories";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About",
  description: `How ${SITE_NAME} works: a demo produce marketplace and portfolio project, built end to end with Stripe test-mode checkout.`,
  alternates: { canonical: "/about" },
};

const STEPS = [
  "Browse the shop and filter by category, organic, or what is in season.",
  "Add produce to your cart. Each listing shows its unit, origin and harvest date, so you know what you are buying.",
  "Create an account and check out securely with Stripe.",
  "Follow the order in your account while the team updates its status.",
];

// Typed against Category so adding a category without a description is a compile error.
const CATEGORY_NOTES: Record<Category, string> = {
  "Grains & Beans": "Rice, maize and dried beans, usually sold by the bag.",
  Vegetables: "Tomatoes, peppers, leafy greens and okra, picked fresh.",
  Fruits: "Mangoes, pineapples and plantains, by the kilo, bunch or piece.",
  "Tubers & Roots": "Yams and sweet potatoes, by the kilo or the crate.",
  "Spices & Herbs": "Dried ginger and fresh herbs such as basil, in small bags or bunches.",
};

const STACK = [
  "Next.js (App Router) and TypeScript",
  "MongoDB with Mongoose",
  "Auth.js for sign in and role-based access",
  "Stripe Checkout in test mode with signed webhooks",
  "Cloudinary for listing photos",
  "Tailwind CSS and shadcn/ui",
  "Deployed on Vercel",
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-12">
      <h2 id={id} className="text-xl font-semibold sm:text-2xl">
        {title}
      </h2>
      <div className="text-muted-foreground mt-4 space-y-4 leading-relaxed">{children}</div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl px-(--space-gutter) py-(--space-section)">
      <h1 className="text-3xl font-semibold sm:text-4xl">About {SITE_NAME}</h1>
      <div className="text-muted-foreground mt-6 space-y-4 text-lg leading-relaxed">
        <p>
          {SITE_NAME} is a produce marketplace. Our team posts listings for grains and beans, vegetables, fruit, tubers
          and roots, and spices and herbs. Customers browse the listings, fill a cart and check out.
        </p>
        <p>
          It is also a portfolio project, built end to end to show what a complete online shop needs behind the
          storefront: a catalogue, accounts, payments, an admin area and a deployment you can open and use.
        </p>
      </div>

      <Section id="how-it-works" title="How it works">
        <ol className="list-decimal space-y-3 pl-6 marker:font-medium">
          {STEPS.map((step) => (
            <li key={step} className="pl-1">
              {step}
            </li>
          ))}
        </ol>
      </Section>

      <Section id="in-the-shop" title="What you will find in the shop">
        <p>
          Every listing shows how it is sold, such as by the kg, the bag or the crate, along with where it was grown and
          when it was harvested. Some listings, especially bulk bags, have a minimum order, and a low stock badge appears
          when supply is running out.
        </p>
        <ul className="divide-border divide-y rounded-xl border">
          {CATEGORIES.map((category) => (
            <li key={category} className="px-4 py-3">
              <span className="text-foreground block font-medium">{category}</span>
              <span className="text-sm">{CATEGORY_NOTES[category]}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="posted-by-our-team" title="Posted by our team">
        <p>
          The admin team creates and updates every listing from a private dashboard, including photos, price, stock,
          origin and harvest date, and manages orders from the same place.
        </p>
      </Section>

      <Section id="built-with" title="Built with">
        <p>The store is a full-stack TypeScript application. These are the main pieces:</p>
        <ul className="list-disc space-y-2 pl-6">
          {STACK.map((item) => (
            <li key={item} className="pl-1">
              {item}
            </li>
          ))}
        </ul>
        <p>
          Prices are always read from the database on the server, never trusted from the browser, and money is stored in
          whole cents.
        </p>
      </Section>

      <Section id="demo" title="This is a demo">
        <p>
          Payments run in Stripe test mode, so nothing is charged and nothing is shipped. To try checkout, use card
          number{" "}
          <code className="bg-muted text-foreground rounded px-1.5 py-0.5 font-mono text-sm whitespace-nowrap">
            4242 4242 4242 4242
          </code>{" "}
          with any future expiry date and any security code.
        </p>
        <p>
          <Link href="/shop" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-base")}>
            Shop the range
          </Link>
        </p>
      </Section>
    </article>
  );
}
