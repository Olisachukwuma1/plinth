import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe config shared by middleware and the full auth setup.
 * Do not import Mongoose, bcrypt or anything Node-only here.
 */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    // Middleware gate. Server code re-checks auth and role independently.
    authorized({ auth, request: { nextUrl } }) {
      const path = nextUrl.pathname;
      const user = auth?.user;
      if (path.startsWith("/admin")) {
        if (!user) return false; // redirects to /login with callbackUrl
        // admin and demo may look; every mutation is refused again on the server.
        return user.role === "admin" || user.role === "demo" ? true : Response.redirect(new URL("/", nextUrl));
      }
      if (path.startsWith("/account")) return !!user;
      return true;
    },
    jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
        token.role = user.role ?? "user";
      }
      return token;
    },
    session({ session, token }) {
      if (token.id) session.user.id = token.id;
      session.user.role = token.role ?? "user";
      return session;
    },
  },
} satisfies NextAuthConfig;
