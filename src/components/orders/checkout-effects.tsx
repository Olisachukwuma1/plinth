"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCartStore } from "@/store/cart";

/** Clears the local cart once the user has returned from Stripe. */
export function ClearCart() {
  const clear = useCartStore((s) => s.clear);
  useEffect(() => {
    void useCartStore.persist.rehydrate();
    clear();
  }, [clear]);
  return null;
}

/** The webhook can land after the redirect, so re-fetch a few times while the order is pending. */
export function AutoRefresh({ times = 10, everyMs = 2000 }: { times?: number; everyMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    let count = 0;
    const id = setInterval(() => {
      count += 1;
      router.refresh();
      if (count >= times) clearInterval(id);
    }, everyMs);
    return () => clearInterval(id);
  }, [router, times, everyMs]);
  return null;
}
