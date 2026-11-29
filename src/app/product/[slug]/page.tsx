import { MapPin, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/product/add-to-cart";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductSpecs } from "@/components/product/product-specs";
import { RelatedProducts } from "@/components/product/related-products";
import { StockStatus } from "@/components/product/stock-status";
import { Badge } from "@/components/ui/badge";
import { formatHarvested, formatPricePerUnit } from "@/lib/format";
import { isLowStock } from "@/lib/stock";
import { getProductBySlug, getRelatedProducts } from "@/lib/products";
import { productSlugSchema } from "@/lib/validators/product";

type Params = Promise<{ slug: string }>;

async function loadProduct(params: Params) {
  const parsed = productSlugSchema.safeParse(await params);
  return parsed.success ? getProductBySlug(parsed.data.slug) : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const product = await loadProduct(params);
  if (!product) return { title: "Product not found", robots: { index: false } };

  const description = product.description.slice(0, 160);
  return {
    title: product.name,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title: product.name,
      description,
      type: "website",
      images: product.images.slice(0, 1),
    },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const product = await loadProduct(params);
  if (!product) notFound();

  const related = await getRelatedProducts(product);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images,
    category: product.category,
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      price: (product.priceCents / 100).toFixed(2),
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <article className="mx-auto max-w-(--container-max) px-(--space-gutter) py-10">
      <script
        type="application/ld+json"
        // "<" is escaped so product text can never close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <nav aria-label="Breadcrumb" className="text-muted-foreground mb-6 text-sm">
        <Link href="/shop" className="hover:text-foreground">
          Shop
        </Link>
        <span aria-hidden="true"> / </span>
        <Link href={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-foreground">
          {product.category}
        </Link>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <ProductGallery images={product.images} name={product.name} />
        <div>
          <h1 className="text-3xl font-semibold sm:text-4xl">{product.name}</h1>
          <p className="text-muted-foreground mt-2 flex items-center gap-1 text-sm">
            <Star className="size-4 fill-current" aria-hidden="true" />
            {product.rating.toFixed(1)} rating
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {product.organic && <Badge>Organic</Badge>}
            {product.inSeason && <Badge variant="secondary">In season</Badge>}
            {isLowStock(product.stock) && <Badge variant="outline">Low stock</Badge>}
          </div>
          <p className="mt-4 text-2xl font-medium">{formatPricePerUnit(product.priceCents, product.unit)}</p>
          <p className="text-muted-foreground text-sm">Sold as: {product.unitLabel}</p>
          <div className="text-muted-foreground mt-3 space-y-1 text-sm">
            {product.origin && (
              <p className="flex items-center gap-1">
                <MapPin className="size-4" aria-hidden="true" />
                {product.origin}
              </p>
            )}
            {formatHarvested(product.harvestDate) && <p>{formatHarvested(product.harvestDate)}</p>}
          </div>
          <div className="mt-3">
            <StockStatus stock={product.stock} unit={product.unit} />
          </div>
          <p className="text-muted-foreground mt-6 max-w-prose">{product.description}</p>
          <div className="mt-6">
            <AddToCart productId={product.id} stock={product.stock} minOrderQty={product.minOrderQty} />
          </div>
          <ProductSpecs specs={product.specs} />
        </div>
      </div>

      <RelatedProducts products={related} />
    </article>
  );
}
