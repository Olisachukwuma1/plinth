import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Placeholder: the count will come from the Zustand cart store later.
export function CartButton({ count = 0 }: { count?: number }) {
  return (
    <Link
      href="/cart"
      aria-label={`Cart, ${count} items`}
      className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "relative")}
    >
      <ShoppingBag />
      <span className="bg-primary text-primary-foreground absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-medium">
        {count}
      </span>
    </Link>
  );
}
