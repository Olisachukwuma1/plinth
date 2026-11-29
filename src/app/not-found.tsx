import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-(--container-max) px-(--space-gutter) py-24 text-center">
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground mt-2">That page does not exist.</p>
      <Link href="/" className={cn(buttonVariants(), "mt-6")}>
        Go home
      </Link>
    </section>
  );
}
