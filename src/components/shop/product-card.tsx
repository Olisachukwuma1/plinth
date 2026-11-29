import { Star } from "lucide-react";
import Image from "next/image";
import { skipOptimization } from "@/lib/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/format";
import type { ProductDTO } from "@/types";

export const PLACEHOLDER_IMAGE = "/images/placeholder.svg";

export function ProductCard({ product }: { product: ProductDTO }) {
  const soldOut = product.stock === 0;
  return (
    <Link
      href={`/product/${product.slug}`}
      className="group focus-visible:ring-ring/50 block rounded-xl outline-none focus-visible:ring-3"
    >
      <div className="bg-muted relative aspect-square overflow-hidden rounded-xl border">
        <Image
          src={product.images[0] ?? PLACEHOLDER_IMAGE}
          alt={product.name}
          fill
          unoptimized={skipOptimization(product.images[0] ?? PLACEHOLDER_IMAGE)}
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {soldOut && (
          <Badge variant="secondary" className="absolute top-2 left-2">
            Sold out
          </Badge>
        )}
      </div>
      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-medium">{product.name}</h3>
          <p className="text-muted-foreground text-sm">{product.category}</p>
        </div>
        <p className="font-medium">{formatPrice(product.priceCents)}</p>
      </div>
      <p className="text-muted-foreground mt-1 flex items-center gap-1 text-xs">
        <Star className="size-3 fill-current" aria-hidden="true" />
        <span>{product.rating.toFixed(1)}</span>
      </p>
    </Link>
  );
}
