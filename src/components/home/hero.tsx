import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const notes = [
  { title: "Desk objects", text: "Small, well made things for the surface you work at." },
  { title: "Demo checkout", text: "Stripe test mode. Nothing is charged or shipped." },
  { title: "Full stack", text: "Next.js, MongoDB, Auth.js and Stripe, built end to end." },
];

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden border-b">
      {/* Soft accent glow behind the glass card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_75%_30%,color-mix(in_oklch,var(--primary)_22%,transparent),transparent_70%),radial-gradient(45%_40%_at_10%_90%,color-mix(in_oklch,var(--primary)_10%,transparent),transparent_70%)]"
      />
      <div className="mx-auto grid max-w-(--container-max) items-center gap-12 px-(--space-gutter) py-(--space-section) lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
        <div>
          <p className="text-primary text-sm font-medium tracking-wide uppercase">
            Demo store
          </p>
          <h1 className="mt-4 text-5xl leading-[1.02] font-semibold sm:text-6xl">
            Objects for your desk.
          </h1>
          <p className="text-muted-foreground mt-6 max-w-prose text-lg">
            Plinth is a portfolio shop for the small things that sit on a desk. Browse the
            range, fill a cart and try the checkout. It is all test mode.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/shop" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-base")}>
              Shop the range
              <ArrowRight data-icon="inline-end" />
            </Link>
            <Link
              href="/about"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5 text-base")}
            >
              About the project
            </Link>
          </div>
        </div>

        <ul className="bg-card/50 divide-y rounded-3xl border p-2 shadow-sm backdrop-blur-md">
          {notes.map((n) => (
            <li key={n.title} className="p-4">
              <h2 className="font-heading text-lg font-semibold">{n.title}</h2>
              <p className="text-muted-foreground mt-1 text-sm">{n.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
