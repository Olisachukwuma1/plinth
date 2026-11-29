import { ProductGrid } from "@/components/shop/product-grid";
import type { ProductDTO } from "@/types";

export function RelatedProducts({ products }: { products: ProductDTO[] }) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby="related-heading" className="mt-16 border-t pt-10">
      <h2 id="related-heading" className="text-2xl font-semibold">
        You may also like
      </h2>
      <div className="mt-6">
        <ProductGrid products={products} />
      </div>
    </section>
  );
}
