import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ProductNotFound() {
  return (
    <section className="mx-auto max-w-(--container-max) px-(--space-gutter) py-24 text-center">
      <h1 className="text-3xl font-semibold">Product not found</h1>
      <p className="text-muted-foreground mt-2">It may have been removed, or the link is wrong.</p>
      <Link href="/shop" className={cn(buttonVariants(), "mt-6")}>
        Back to shop
      </Link>
    </section>
  );
}
