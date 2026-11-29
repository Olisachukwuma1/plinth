import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/user";

/** Requires a signed-in user. Redirects to /login otherwise. */
export async function requireUser(callbackUrl: string) {
  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return session.user;
}

/**
 * Requires an admin. The role is re-read from the database rather than trusted
 * from the JWT, so a demoted admin loses access immediately.
 */
export async function requireAdmin(callbackUrl = "/admin") {
  const user = await requireUser(callbackUrl);
  await connectDB();
  const dbUser = await User.findById(user.id).select("role").lean();
  if (!dbUser || dbUser.role !== "admin") redirect("/");
  return user;
}

/**
 * Returns a same-site path. Middleware passes callbackUrl as an absolute URL, so
 * only the path and query are kept and the origin is always discarded. That means
 * a value like https://evil.com/x can only ever redirect to /x on this site.
 */
export function safeRedirect(value: unknown, fallback = "/account"): string {
  if (typeof value !== "string" || value === "") return fallback;
  try {
    const url = new URL(value, "http://placeholder.invalid");
    return url.pathname.startsWith("/") ? url.pathname + url.search : fallback;
  } catch {
    return fallback;
  }
}
