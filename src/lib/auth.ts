import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { authConfig } from "@/lib/auth.config";
import { connectDB } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { loginSchema } from "@/lib/validators/auth";
import { User } from "@/models/user";

// Compared against when the email is unknown, so timing does not reveal which emails exist.
const DUMMY_HASH = "$2b$12$Ap7C6nnnzZaZcvMxHwxvkeLdoxZ.kDHIZaugrFy4.Zi2VezaG4YDG";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...(process.env.AUTH_GOOGLE_ID ? [Google] : []),
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        await connectDB();
        const user = await User.findOne({ email }).select("+passwordHash");
        const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
        if (!user || !user.passwordHash || !valid) return null;

        return { id: user._id.toString(), name: user.name, email: user.email, role: user.role };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    // Only accept Google accounts whose email Google has verified.
    signIn({ account, profile }) {
      if (account?.provider === "google") return profile?.email_verified === true;
      return true;
    },
    async jwt(params) {
      const { account, profile } = params;
      if (account?.provider === "google" && profile?.email) {
        await connectDB();
        const dbUser = await User.findOneAndUpdate(
          { email: profile.email.toLowerCase() },
          { $setOnInsert: { name: profile.name ?? profile.email, role: "user" } },
          { upsert: true, new: true },
        );
        params.token.id = dbUser._id.toString();
        params.token.role = dbUser.role;
        return params.token;
      }
      return authConfig.callbacks.jwt(params);
    },
  },
});
