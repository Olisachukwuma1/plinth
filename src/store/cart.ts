import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CART_STORAGE_KEY } from "@/lib/site";

// The cart stores IDs and quantities only. Prices always come from the server.
export interface CartItem {
  productId: string;
  qty: number;
}

interface CartState {
  items: CartItem[];
  add: (productId: string, qty: number, max: number) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  /** Replace the cart with server-reconciled lines (drops unavailable items). */
  sync: (items: CartItem[]) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (productId, qty, max) =>
        set((state) => {
          const existing = state.items.find((i) => i.productId === productId);
          const next = Math.min((existing?.qty ?? 0) + qty, Math.max(0, max));
          if (next <= 0) return state;
          return {
            items: existing
              ? state.items.map((i) => (i.productId === productId ? { ...i, qty: next } : i))
              : [...state.items, { productId, qty: next }],
          };
        }),
      setQty: (productId, qty) =>
        set((s) => ({
          items:
            qty <= 0
              ? s.items.filter((i) => i.productId !== productId)
              : s.items.map((i) => (i.productId === productId ? { ...i, qty } : i)),
        })),
      remove: (productId) => set((s) => ({ items: s.items.filter((i) => i.productId !== productId) })),
      sync: (items) => set({ items }),
      clear: () => set({ items: [] }),
    }),
    {
      name: CART_STORAGE_KEY,
      partialize: (state) => ({ items: state.items }),
      // Hydrated manually on the client (see CartCount) to avoid SSR mismatches.
      skipHydration: true,
    },
  ),
);

export const selectCartCount = (s: CartState) => s.items.reduce((n, i) => n + i.qty, 0);
