import type { SortOrder } from "mongoose";
import { connectDB } from "@/lib/db";
import type { ProductListQuery, SortOption } from "@/lib/validators/product";
import { Product } from "@/models/product";
import type { Paginated, ProduceUnit, ProductDTO } from "@/types";

export type ProductLean = {
  _id: { toString(): string };
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  category: string;
  images: string[];
  stock: number;
  rating?: number | null;
  featured?: boolean | null;
  specs: { label: string; value: string }[];
  unit?: ProduceUnit | null;
  unitLabel?: string | null;
  origin?: string | null;
  harvestDate?: Date | null;
  organic?: boolean | null;
  minOrderQty?: number | null;
  inSeason?: boolean | null;
};

export function toDTO(p: ProductLean): ProductDTO {
  return {
    id: p._id.toString(),
    name: p.name,
    slug: p.slug,
    description: p.description,
    priceCents: p.priceCents,
    category: p.category,
    images: p.images,
    stock: p.stock,
    rating: p.rating ?? 0,
    featured: p.featured ?? false,
    specs: p.specs.map((s) => ({ label: s.label, value: s.value })),
    unit: p.unit ?? "kg",
    unitLabel: p.unitLabel ?? "1 kg",
    origin: p.origin ?? "",
    harvestDate: p.harvestDate ? p.harvestDate.toISOString() : null,
    organic: p.organic ?? false,
    minOrderQty: p.minOrderQty ?? 1,
    inSeason: p.inSeason ?? true,
  };
}

const SORTS: Record<SortOption, Record<string, SortOrder>> = {
  featured: { featured: -1, rating: -1, _id: 1 },
  "price-asc": { priceCents: 1, _id: 1 },
  "price-desc": { priceCents: -1, _id: 1 },
  rating: { rating: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function listProducts(query: ProductListQuery): Promise<Paginated<ProductDTO>> {
  await connectDB();
  const { q, category, sort, page, limit, organic, inSeason } = query;

  const filter: Record<string, unknown> = {};
  if (category) filter.category = category;
  if (organic) filter.organic = true;
  if (inSeason) filter.inSeason = true;
  if (q) {
    // Case-insensitive substring match so partial words work ("walnu"). Input is escaped.
    const re = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: re }, { description: re }, { category: re }];
  }

  const [total, docs] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter)
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit)
      .lean<ProductLean[]>(),
  ]);

  return {
    items: docs.map(toDTO),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getProductBySlug(slug: string): Promise<ProductDTO | null> {
  await connectDB();
  const doc = await Product.findOne({ slug }).lean<ProductLean | null>();
  return doc ? toDTO(doc) : null;
}

/** Same-category products first, topped up with the best-rated others. */
export async function getRelatedProducts(product: ProductDTO, count = 4): Promise<ProductDTO[]> {
  await connectDB();
  let docs = await Product.find({ slug: { $ne: product.slug }, category: product.category })
    .sort({ rating: -1, _id: 1 })
    .limit(count)
    .lean<ProductLean[]>();

  if (docs.length < count) {
    const skip = [product.slug, ...docs.map((d) => d.slug)];
    const more = await Product.find({ slug: { $nin: skip } })
      .sort({ rating: -1, _id: 1 })
      .limit(count - docs.length)
      .lean<ProductLean[]>();
    docs = [...docs, ...more];
  }
  return docs.map(toDTO);
}
