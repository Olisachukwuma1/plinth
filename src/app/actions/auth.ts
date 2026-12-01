"use server";

import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { z } from "zod";
import { safeRedirect } from "@/lib/auth-guard";
import { signIn, signOut } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { checkRateLimits, clientIp, formatWait, hashKey } from "@/lib/rate-limit";
import { loginSchema, registerSchema } from "@/lib/validators/auth";
import { User } from "@/models/user";

export interface AuthFormState {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Set when the caller was rate limited: seconds until they may try again. */
  retryAfterSeconds?: number;
  /** Echoed back so the form keeps what the user typed (never the password). */
  values?: { name?: string; email?: string };
}

const text = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
};

const tooMany = (values: AuthFormState["values"], retryAfterSeconds: number): AuthFormState => ({
  values,
  retryAfterSeconds,
  error: `Too many attempts. Please try again in ${formatWait(retryAfterSeconds)}.`,
});

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = { email: text(formData, "email") };
  const parsed = loginSchema.safeParse({ email: values.email, password: text(formData, "password") });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };

  // Server actions cannot set a 429 status or Retry-After header, so the wait is returned in the state.
  const limited = await checkRateLimits([
    ["loginIp", clientIp(await headers())],
    ["loginEmail", hashKey(parsed.data.email)],
  ]);
  if (!limited.ok) return tooMany(values, limited.retryAfterSeconds);

  try {
    await signIn("credentials", { ...parsed.data, redirectTo: safeRedirect(formData.get("callbackUrl")) });
  } catch (err) {
    if (err instanceof AuthError) {
      return {
        values,
        error:
          err.type === "CredentialsSignin"
            ? "Invalid email or password."
            : "Something went wrong. Please try again.",
      };
    }
    throw err; // the redirect after a successful sign-in is thrown and must propagate
  }
  return {};
}

export async function registerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const values = { name: text(formData, "name"), email: text(formData, "email") };
  const parsed = registerSchema.safeParse({ ...values, password: text(formData, "password") });
  if (!parsed.success) return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };

  const { name, email, password } = parsed.data;

  const limited = await checkRateLimits([
    ["registerIp", clientIp(await headers())],
    ["registerEmail", hashKey(email)],
  ]);
  if (!limited.ok) return tooMany(values, limited.retryAfterSeconds);

  try {
    await connectDB();
    if (await User.exists({ email })) {
      return { values, fieldErrors: { email: ["An account with this email already exists."] } };
    }
    await User.create({ name, email, passwordHash: await hashPassword(password), role: "user" });
  } catch (err) {
    if (typeof err === "object" && err && "code" in err && err.code === 11000) {
      return { values, fieldErrors: { email: ["An account with this email already exists."] } };
    }
    console.error("Register failed:", err instanceof Error ? err.message : "unknown");
    return { values, error: "Could not create your account. Please try again." };
  }

  try {
    await signIn("credentials", { email, password, redirectTo: safeRedirect(formData.get("callbackUrl")) });
  } catch (err) {
    if (err instanceof AuthError) return { values, error: "Account created. Please sign in." };
    throw err;
  }
  return {};
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
