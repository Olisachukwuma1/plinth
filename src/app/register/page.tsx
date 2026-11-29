import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { GoogleButton } from "@/components/auth/google-button";
import { RegisterForm } from "@/components/auth/register-form";
import { auth } from "@/lib/auth";
import { safeRedirect } from "@/lib/auth-guard";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

type SearchParams = Promise<{ callbackUrl?: string }>;

export default async function RegisterPage({ searchParams }: { searchParams: SearchParams }) {
  const callbackUrl = safeRedirect((await searchParams).callbackUrl);
  if ((await auth())?.user) redirect(callbackUrl);

  return (
    <AuthCard
      title="Create account"
      description="Demo store: use any email. No real orders are placed."
      footer={
        <>
          Already have an account?{" "}
          <Link href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="text-foreground underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      <GoogleButton callbackUrl={callbackUrl} />
      <RegisterForm callbackUrl={callbackUrl} />
    </AuthCard>
  );
}
