import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { shopHref } from "@/lib/shop-url";
import { cn } from "@/lib/utils";
import type { ProductListQuery } from "@/lib/validators/product";

export function Pagination({ query, totalPages }: { query: ProductListQuery; totalPages: number }) {
  if (totalPages <= 1) return null;
  const { page } = query;
  const disabled = "pointer-events-none opacity-50";

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-4">
      <Link
        href={shopHref(query, { page: page - 1 })}
        aria-disabled={page <= 1}
        tabIndex={page <= 1 ? -1 : undefined}
        className={cn(buttonVariants({ variant: "outline" }), page <= 1 && disabled)}
      >
        Previous
      </Link>
      <span className="text-muted-foreground text-sm">
        Page {page} of {totalPages}
      </span>
      <Link
        href={shopHref(query, { page: page + 1 })}
        aria-disabled={page >= totalPages}
        tabIndex={page >= totalPages ? -1 : undefined}
        className={cn(buttonVariants({ variant: "outline" }), page >= totalPages && disabled)}
      >
        Next
      </Link>
    </nav>
  );
}
