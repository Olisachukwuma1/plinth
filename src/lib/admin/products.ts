import { requireAdmin } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { toDTO, type ProductLean } from "@/lib/products";
import { Product } from "@/models/product";
import type { ProductDTO } from "@/types";

/** Admin-only: re-checks the admin role in the database on every call. */
export async function listAdminProducts(): Promise<ProductDTO[]> {
  await requireAdmin("/admin/products");
  await connectDB();
  const docs = await Product.find().sort({ name: 1 }).lean<ProductLean[]>();
  return docs.map(toDTO);
}
