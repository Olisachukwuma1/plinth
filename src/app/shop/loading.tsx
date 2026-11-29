import { ProductGridSkeleton } from "@/components/shop/product-grid";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <section className="mx-auto max-w-(--container-max) px-(--space-gutter) py-12" aria-busy="true">
      <h1 className="text-3xl font-semibold">Shop</h1>
      <Skeleton className="mt-3 h-4 w-24" />
      <div className="mt-6 space-y-4">
        <Skeleton className="h-9 w-full max-w-md" />
        <div className="flex gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-7 w-20 rounded-full" />
          ))}
        </div>
      </div>
      <div className="mt-8">
        <ProductGridSkeleton />
      </div>
    </section>
  );
}
