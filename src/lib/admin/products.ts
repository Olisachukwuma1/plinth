import { requireAdmin } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { Product } from "@/models/product";
import type { ProductDTO } from "@/types";

type Lean = {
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
};

/** Admin-only: re-checks the admin role in the database on every call. */
export async function listAdminProducts(): Promise<ProductDTO[]> {
  await requireAdmin("/admin/products");
  await connectDB();
  const docs = await Product.find().sort({ name: 1 }).lean<Lean[]>();
  return docs.map((p) => ({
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
  }));
}
