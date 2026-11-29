import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { jsonError, serverError, validationError } from "@/lib/api";
import { getProductBySlug } from "@/lib/products";
import { productSlugSchema } from "@/lib/validators/product";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const parsed = productSlugSchema.safeParse(await ctx.params);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const product = await getProductBySlug(parsed.data.slug);
    if (!product) return jsonError(404, "Product not found");
    return NextResponse.json(product);
  } catch (err) {
    return serverError(err);
  }
}
