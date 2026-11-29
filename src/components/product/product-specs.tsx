import type { ProductSpec } from "@/types";

export function ProductSpecs({ specs }: { specs: ProductSpec[] }) {
  if (specs.length === 0) return null;
  return (
    <section aria-labelledby="specs-heading" className="mt-8">
      <h2 id="specs-heading" className="text-lg font-semibold">
        Specifications
      </h2>
      <dl className="mt-3 divide-y rounded-xl border text-sm">
        {specs.map((s) => (
          <div key={s.label} className="flex justify-between gap-4 px-4 py-2.5">
            <dt className="text-muted-foreground">{s.label}</dt>
            <dd className="text-right font-medium">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
