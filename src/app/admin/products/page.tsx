import type { Metadata } from "next";
import { ProductAdmin } from "@/components/admin/product-admin";
import { listAdminProducts } from "@/lib/admin/products";

export const metadata: Metadata = { title: "Admin products", robots: { index: false } };

export default async function AdminProductsPage() {
  // listAdminProducts re-checks the admin role in the database on every request.
  const { products, readOnly } = await listAdminProducts();
  return <ProductAdmin products={products} readOnly={readOnly} />;
}
