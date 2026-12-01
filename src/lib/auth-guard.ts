import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/models/user";

export const READ_ONLY_MESSAGE = "This is a read-only demo account. Changes are disabled.";

type StaffRole = "admin" | "demo";

/** Requires a signed-in user. Redirects to /login otherwise. */
export async function requireUser(callbackUrl: string) {
  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return session.user;
}

/**
 * Requires an admin or the read-only demo user, for pages that only display data.
 * The role is re-read from the database rather than trusted from the JWT, so a
 * demoted admin loses access immediately. Customers and visitors are redirected.
 */
export async function requireStaff(callbackUrl = "/admin"): Promise<{ id: string; role: StaffRole }> {
  const user = await requireUser(callbackUrl);
  await connectDB();
  const dbUser = await User.findById(user.id).select("role").lean();
  if (!dbUser || (dbUser.role !== "admin" && dbUser.role !== "demo")) redirect("/");
  return { id: user.id, role: dbUser.role };
}

export type MutationGuard = { ok: true; id: string } | { ok: false; error: string; forbidden: true };

/**
 * For anything that changes data (server actions). Only a real admin passes. The demo
 * user is refused here, on the server, so hiding buttons in the UI is never the protection.
 * Server actions cannot send an HTTP status, so the refusal is returned as `forbidden`.
 */
export async function requireAdminMutation(callbackUrl = "/admin"): Promise<MutationGuard> {
  const staff = await requireStaff(callbackUrl);
  if (staff.role !== "admin") return { ok: false, error: READ_ONLY_MESSAGE, forbidden: true };
  return { ok: true, id: staff.id };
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
