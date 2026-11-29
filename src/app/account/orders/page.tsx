import type { Metadata } from "next";
import Link from "next/link";
import { OrderCard } from "@/components/orders/order-card";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth-guard";
import { listUserOrders } from "@/lib/orders";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Your orders", robots: { index: false } };

export default async function OrdersPage() {
  const user = await requireUser("/account/orders");
  const orders = await listUserOrders(user.id);

  return (
    <section className="mx-auto max-w-3xl px-(--space-gutter) py-12">
      <h1 className="text-3xl font-semibold">Your orders</h1>
      <p className="text-muted-foreground mt-2 text-sm">Demo store: these are test-mode orders.</p>
      {orders.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-medium">No orders yet.</p>
          <Link href="/shop" className={cn(buttonVariants({ variant: "outline" }), "mt-4")}>
            Browse the shop
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </ul>
      )}
    </section>
  );
}
