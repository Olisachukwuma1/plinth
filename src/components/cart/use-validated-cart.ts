"use client";

import { useEffect, useState } from "react";
import { useCartStore, type CartItem } from "@/store/cart";
import type { ValidatedCart } from "@/types";

type Status = "idle" | "loading" | "error";

const sameItems = (a: CartItem[], b: CartItem[]) =>
  a.length === b.length && a.every((x, i) => x.productId === b[i].productId && x.qty === b[i].qty);

/**
 * Sends the cart's IDs and quantities to /api/cart/validate and returns the
 * server's trusted response. The UI must render prices, totals and stock only
 * from `cart`, never from local state.
 */
export function useValidatedCart(enabled: boolean) {
  const items = useCartStore((s) => s.items);
  const sync = useCartStore((s) => s.sync);
  const [cart, setCart] = useState<ValidatedCart | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [notice, setNotice] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setNotice(null);
      return;
    }
    if (items.length === 0) {
      setCart(null);
      setStatus("idle");
      return;
    }

    // Aborting on cleanup means a stale response can never overwrite a newer cart.
    const controller = new AbortController();
    setStatus("loading");

    fetch("/api/cart/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(items.map(({ productId, qty }) => ({ productId, qty }))),
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ValidatedCart>;
      })
      .then((data) => {
        setCart(data);
        setStatus("idle");

        if (data.unavailable.length > 0 || data.items.some((i) => i.adjusted)) {
          setNotice("Some items were removed or reduced because of stock changes.");
        }
        // Make the stored IDs and quantities match what the server accepted.
        const trusted = data.items.map(({ productId, qty }) => ({ productId, qty }));
        const current = useCartStore.getState().items;
        const unchanged = sameItems(
          [...current].sort((a, b) => a.productId.localeCompare(b.productId)),
          [...trusted].sort((a, b) => a.productId.localeCompare(b.productId)),
        );
        if (!unchanged) sync(trusted);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setStatus("error");
      });

    return () => controller.abort();
  }, [enabled, items, sync, attempt]);

  return { cart, status, notice, retry: () => setAttempt((n) => n + 1) };
}
