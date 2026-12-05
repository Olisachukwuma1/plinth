import { ProductGridSkeleton } from "@/components/shop/product-grid";
import { Skeleton } from "@/components/ui/skeleton";

// Mirrors the page: header, a toolbar band, then the grid at the same widths and spacing.
export default function Loading() {
  return (
    <div aria-busy="true">
      <span className="sr-only" role="status">
        Loading produce
      </span>
      <section className="mx-auto max-w-(--container-max) px-(--space-gutter) pt-12 pb-6">
        <h1 className="text-3xl font-semibold">Fresh produce</h1>
        <Skeleton className="mt-3 h-5 w-72 max-w-full" />
        <Skeleton className="mt-4 h-10 w-full sm:hidden" />
      </section>

      <div className="border-b">
        <div className="mx-auto max-w-(--container-max) px-(--space-gutter)">
          <div className="hidden sm:block">
            <div className="flex items-center gap-4 py-4">
              <Skeleton className="h-10 flex-1" />
              <Skeleton className="h-10 w-48" />
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t py-4">
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="h-8 w-24 rounded-full" />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 py-3 sm:hidden">
            <Skeleton className="h-11" />
            <Skeleton className="h-11" />
          </div>
        </div>
      </div>

      <section className="mx-auto max-w-(--container-max) px-(--space-gutter) pt-6 pb-12">
        <ProductGridSkeleton />
      </section>
    </div>
  );
}
