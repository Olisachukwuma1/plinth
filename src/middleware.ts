import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

// Edge-safe instance: uses only the shared config, no database access.
export const { auth: middleware } = NextAuth(authConfig);

export const config = { matcher: ["/account/:path*", "/admin/:path*"] };
