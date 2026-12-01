"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminMutation } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { productFormSchema, productIdSchema, slugify } from "@/lib/validators/admin-product";
import { Product } from "@/models/product";

export interface ProductFormState {
  ok?: boolean;
  /** True when the server refused the change because the account is read-only. */
  forbidden?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
}

const text = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
};

function refresh() {
  revalidatePath("/admin/products");
  revalidatePath("/shop");
}

const isDuplicate = (err: unknown) =>
  typeof err === "object" && err !== null && "code" in err && (err as { code?: number }).code === 11000;

function parseForm(formData: FormData) {
  return productFormSchema.safeParse({
    name: text(formData, "name"),
    slug: text(formData, "slug"),
    description: text(formData, "description"),
    price: text(formData, "price"),
    category: text(formData, "category"),
    stock: text(formData, "stock"),
    rating: text(formData, "rating") || "0",
    featured: formData.get("featured") === "on",
    unit: text(formData, "unit"),
    unitLabel: text(formData, "unitLabel"),
    origin: text(formData, "origin"),
    harvestDate: text(formData, "harvestDate"),
    organic: formData.get("organic") === "on",
    inSeason: formData.get("inSeason") === "on",
    minOrderQty: text(formData, "minOrderQty") || "1",
    images: text(formData, "images"),
    specs: text(formData, "specs"),
  });
}

function toDoc(v: z.infer<typeof productFormSchema>) {
  const { price, ...rest } = v;
  return { ...rest, slug: v.slug || slugify(v.name), priceCents: price };
}

export async function createProductAction(_prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  const guard = await requireAdminMutation("/admin/products");
  if (!guard.ok) return { error: guard.error, forbidden: true };
  const parsed = parseForm(formData);
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  try {
    await connectDB();
    await Product.create(toDoc(parsed.data));
  } catch (err) {
    if (isDuplicate(err)) return { fieldErrors: { slug: ["That slug is already used"] } };
    console.error("Create product failed:", err instanceof Error ? err.message : "unknown");
    return { error: "Could not create the product." };
  }
  refresh();
  return { ok: true };
}

export async function updateProductAction(_prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  const guard = await requireAdminMutation("/admin/products");
  if (!guard.ok) return { error: guard.error, forbidden: true };
  const id = productIdSchema.safeParse(text(formData, "id"));
  if (!id.success) return { error: "Invalid product id" };
  const parsed = parseForm(formData);
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors };

  try {
    await connectDB();
    const result = await Product.updateOne({ _id: id.data }, { $set: toDoc(parsed.data) }, { runValidators: true });
    if (result.matchedCount === 0) return { error: "Product not found" };
  } catch (err) {
    if (isDuplicate(err)) return { fieldErrors: { slug: ["That slug is already used"] } };
    console.error("Update product failed:", err instanceof Error ? err.message : "unknown");
    return { error: "Could not save the product." };
  }
  refresh();
  return { ok: true };
}

export async function deleteProductAction(productId: string): Promise<{ ok: boolean; error?: string }> {
  const guard = await requireAdminMutation("/admin/products");
  if (!guard.ok) return { ok: false, error: guard.error };
  const id = productIdSchema.safeParse(productId);
  if (!id.success) return { ok: false, error: "Invalid product id" };

  await connectDB();
  const result = await Product.deleteOne({ _id: id.data });
  if (result.deletedCount === 0) return { ok: false, error: "Product not found" };
  refresh();
  return { ok: true };
}
