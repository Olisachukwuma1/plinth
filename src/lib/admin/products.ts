import { requireStaff } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { toDTO, type ProductLean } from "@/lib/products";
import { Product } from "@/models/product";
import type { ProductDTO } from "@/types";

/**
 * Admin and demo only: re-checks the role in the database on every call.
 * `readOnly` is true for the demo account, which may look but not change anything.
 */
export async function listAdminProducts(): Promise<{ products: ProductDTO[]; readOnly: boolean }> {
  const staff = await requireStaff("/admin/products");
  await connectDB();
  const docs = await Product.find().sort({ name: 1 }).lean<ProductLean[]>();
  return { products: docs.map(toDTO), readOnly: staff.role === "demo" };
}
