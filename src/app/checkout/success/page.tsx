import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoRefresh, ClearCart } from "@/components/orders/checkout-effects";
import { OrderCard } from "@/components/orders/order-card";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth-guard";
import { getUserOrderBySession } from "@/lib/orders";
import { cn } from "@/lib/utils";
import { checkoutSuccessQuerySchema } from "@/lib/validators/checkout";

export const metadata: Metadata = { title: "Order confirmation", robots: { index: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function CheckoutSuccessPage({ searchParams }: { searchParams: SearchParams }) {
  const parsed = checkoutSuccessQuerySchema.safeParse(await searchParams);
  if (!parsed.success) notFound();
  const { session_id } = parsed.data;

  const user = await requireUser(`/checkout/success?session_id=${session_id}`);
  const order = await getUserOrderBySession(user.id, session_id);
  if (!order) notFound();

  const pending = order.status === "pending";
  const cancelled = order.status === "cancelled";
  return (
    <section className="mx-auto max-w-xl px-(--space-gutter) py-16">
      <ClearCart />
      {pending && <AutoRefresh />}
      <h1 className="text-3xl font-semibold">{pending ? "Confirming your payment" : cancelled ? "Your order was cancelled" : "Thank you for your order"}</h1>
      <p className="text-muted-foreground mt-2" role="status">
        {pending
          ? "Your payment went through on Stripe. We are waiting for confirmation, this usually takes a few seconds."
          : cancelled
            ? order.cancelReason === "out_of_stock"
              ? "Sorry, an item sold out while you were paying, so your payment is being refunded in full (test mode)."
              : "This order was cancelled and nothing was charged."
            : "Test-mode payment received. Nothing will actually ship: this is a demo store."}
      </p>
      <ul className="mt-8">
        <OrderCard order={order} />
      </ul>
      <div className="mt-8 flex gap-3">
        <Link href="/account/orders" className={cn(buttonVariants())}>
          View your orders
        </Link>
        <Link href="/shop" className={cn(buttonVariants({ variant: "outline" }))}>
          Keep shopping
        </Link>
      </div>
    </section>
  );
}
