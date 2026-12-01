import type { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { auth } from "@/lib/auth";
import { READ_ONLY_MESSAGE } from "@/lib/auth-guard";
import { connectDB } from "@/lib/db";
import { User } from "@/models/user";

type Guard = { ok: true; userId: string } | { ok: false; response: NextResponse };

/**
 * For API routes that change data or spend money (JSON 401 and 403 instead of redirects).
 * Only an admin passes: the read-only demo user gets 403. The role is re-read from the
 * database, not trusted from the JWT, so a demoted admin loses access at once.
 */
export async function requireAdminApi(): Promise<Guard> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, response: jsonError(401, "Sign in required") };

  await connectDB();
  const dbUser = await User.findById(userId).select("role").lean();
  if (dbUser?.role === "demo") return { ok: false, response: jsonError(403, READ_ONLY_MESSAGE) };
  if (!dbUser || dbUser.role !== "admin") return { ok: false, response: jsonError(403, "Admin access required") };

  return { ok: true, userId };
}
