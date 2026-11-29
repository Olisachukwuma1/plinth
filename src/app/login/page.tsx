import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { GoogleButton } from "@/components/auth/google-button";
import { LoginForm } from "@/components/auth/login-form";
import { auth } from "@/lib/auth";
import { safeRedirect } from "@/lib/auth-guard";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

type SearchParams = Promise<{ callbackUrl?: string; error?: string }>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const { callbackUrl: rawCallback, error } = await searchParams;
  const callbackUrl = safeRedirect(rawCallback);
  if ((await auth())?.user) redirect(callbackUrl);

  return (
    <AuthCard
      title="Sign in"
      description={`Welcome back to ${SITE_NAME}.`}
      footer={
        <>
          New here?{" "}
          <Link href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="text-foreground underline underline-offset-4">
            Create an account
          </Link>
        </>
      }
    >
      {error && (
        <p role="alert" className="bg-destructive/10 text-destructive mb-4 rounded-lg p-3 text-sm">
          Sign in failed. Please try again.
        </p>
      )}
      <GoogleButton callbackUrl={callbackUrl} />
      <LoginForm callbackUrl={callbackUrl} />
    </AuthCard>
  );
}
