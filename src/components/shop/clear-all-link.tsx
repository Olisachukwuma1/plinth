import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { clearAllHref, type UrlState } from "@/lib/shop-url";
import { cn } from "@/lib/utils";

/** "Clear all": a plain link, so it works without JavaScript. Keeps the sort order, drops everything else. */
export function ClearAllLink({ query, variant = "ghost", className }: {
  query: UrlState;
  variant?: "ghost" | "outline";
  className?: string;
}) {
  return (
    <Link href={clearAllHref(query)} className={cn(buttonVariants({ variant, size: "sm" }), className)}>
      Clear all
    </Link>
  );
}
