"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/store/cart";

/** Sends only IDs and quantities. The server prices the order from the database. */
export function CheckoutButton({ disabled, onConflict }: { disabled: boolean; onConflict: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function checkout() {
    setBusy(true);
    setError(null);
    try {
      const { items } = useCartStore.getState();
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(items.map(({ productId, qty }) => ({ productId, qty }))),
      });
      if (res.status === 401) {
        router.push(`/login?callbackUrl=${encodeURIComponent("/shop")}`);
        return;
      }
      if (res.status === 422) {
        setError("Some items are below the minimum order quantity. Please adjust them in your cart.");
        onConflict();
        return;
      }
      if (res.status === 409) {
        setError("Some items changed, so we refreshed your cart. Please review it.");
        onConflict();
        return;
      }
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "Checkout failed");
      window.location.assign(data.url);
    } catch {
      setError("Could not start checkout. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button size="lg" className="h-10 w-full" disabled={disabled || busy} onClick={checkout}>
        {busy ? "Redirecting to Stripe..." : "Checkout"}
      </Button>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
