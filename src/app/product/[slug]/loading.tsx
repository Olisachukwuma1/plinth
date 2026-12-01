import { Skeleton } from "@/components/ui/skeleton";

export default function ProductLoading() {
  return (
    <article className="mx-auto max-w-(--container-max) px-(--space-gutter) py-10" aria-busy="true">
      <span className="sr-only" role="status">
        Loading product
      </span>
      <Skeleton className="mb-6 h-4 w-40" />
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <Skeleton className="aspect-square w-full rounded-2xl" />
          <div className="mt-3 flex gap-2">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="size-16 rounded-lg" />
            ))}
          </div>
        </div>
        <div>
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="mt-3 h-4 w-28" />
          <div className="mt-3 flex gap-2">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="mt-4 h-8 w-40" />
          <Skeleton className="mt-2 h-4 w-32" />
          <Skeleton className="mt-6 h-4 w-full max-w-prose" />
          <Skeleton className="mt-2 h-4 w-5/6 max-w-prose" />
          <Skeleton className="mt-2 h-4 w-2/3 max-w-prose" />
          <div className="mt-6 flex items-center gap-3">
            <Skeleton className="h-9 w-28" />
            <Skeleton className="h-9 flex-1" />
          </div>
        </div>
      </div>
    </article>
  );
}
