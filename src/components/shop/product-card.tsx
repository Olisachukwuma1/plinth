import { MapPin, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatHarvested, formatPricePerUnit } from "@/lib/format";
import { skipOptimization } from "@/lib/image";
import { isLowStock } from "@/lib/stock";
import type { ProductDTO } from "@/types";

export const PLACEHOLDER_IMAGE = "/images/placeholder.svg";

export function ProductCard({ product }: { product: ProductDTO }) {
  const soldOut = product.stock === 0;
  const harvested = formatHarvested(product.harvestDate);
  const src = product.images[0] ?? PLACEHOLDER_IMAGE;
  return (
    <Link
      href={`/product/${product.slug}`}
      className="group focus-visible:ring-ring/50 block rounded-xl outline-none focus-visible:ring-3"
    >
      <div className="bg-muted relative aspect-square overflow-hidden rounded-xl border">
        <Image
          src={src}
          alt={product.name}
          fill
          unoptimized={skipOptimization(src)}
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {soldOut && <Badge variant="secondary">Sold out</Badge>}
          {product.organic && <Badge>Organic</Badge>}
          {isLowStock(product.stock) && <Badge variant="outline" className="bg-background/80">Low stock</Badge>}
        </div>
      </div>
      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-medium">{product.name}</h3>
          <p className="text-muted-foreground text-sm">{product.category}</p>
        </div>
        <p className="shrink-0 font-medium">{formatPricePerUnit(product.priceCents, product.unit)}</p>
      </div>
      <div className="text-muted-foreground mt-1 space-y-0.5 text-xs">
        {product.origin && (
          <p className="flex items-center gap-1">
            <MapPin className="size-3" aria-hidden="true" />
            {product.origin}
          </p>
        )}
        {harvested && <p>{harvested}</p>}
        <p className="flex items-center gap-1">
          <Star className="size-3 fill-current" aria-hidden="true" />
          {product.rating.toFixed(1)}
        </p>
      </div>
    </Link>
  );
}
