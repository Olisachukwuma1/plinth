import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { serverError, validationError } from "@/lib/api";
import { listProducts } from "@/lib/products";
import { productListQuerySchema } from "@/lib/validators/product";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const parsed = productListQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return validationError(parsed.error);

  try {
    return NextResponse.json(await listProducts(parsed.data));
  } catch (err) {
    return serverError(err);
  }
}
