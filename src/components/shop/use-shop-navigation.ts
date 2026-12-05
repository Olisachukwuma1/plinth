"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { shopHref, type UrlState } from "@/lib/shop-url";

/**
 * Changes the URL search params and lets the server component re-render. The URL stays the single
 * source of truth for filters. Any change goes back to page 1, and the scroll position is kept so
 * the sticky controls do not jump.
 */
export function useShopNavigation(query: UrlState) {
  const router = useRouter();
  const [pending, start] = useTransition();

  function go(overrides: Partial<UrlState>) {
    start(() => router.push(shopHref(query, { ...overrides, page: 1 }), { scroll: false }));
  }

  return { go, pending };
}
