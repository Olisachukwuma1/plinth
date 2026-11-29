import type { Metadata } from "next";
import { requireUser } from "@/lib/auth-guard";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireUser("/account");
  return (
    <section className="mx-auto max-w-(--container-max) px-(--space-gutter) py-12">
      <h1 className="text-3xl font-semibold">Account</h1>
      <p className="text-muted-foreground mt-2">
        Signed in as {user.name} ({user.email}). Order history will appear here.
      </p>
    </section>
  );
}
