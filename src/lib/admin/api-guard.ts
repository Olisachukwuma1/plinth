import type { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/user";

type Guard = { ok: true; userId: string } | { ok: false; response: NextResponse };

/**
 * For API routes (JSON 401 and 403 instead of redirects). The role is re-read from
 * the database, not trusted from the JWT, so a demoted admin loses access at once.
 */
export async function requireAdminApi(): Promise<Guard> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, response: jsonError(401, "Sign in required") };

  await connectDB();
  const dbUser = await User.findById(userId).select("role").lean();
  if (!dbUser || dbUser.role !== "admin") return { ok: false, response: jsonError(403, "Admin access required") };

  return { ok: true, userId };
}
