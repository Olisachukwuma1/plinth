import { formatPrice } from "@/lib/format";
import type { ValidatedCart } from "@/types";

type Props = Pick<
  ValidatedCart,
  "subtotalCents" | "freeShippingThresholdCents" | "freeShippingRemainingCents" | "qualifiesForFreeShipping"
>;

export function FreeShippingProgress({
  subtotalCents,
  freeShippingThresholdCents,
  freeShippingRemainingCents,
  qualifiesForFreeShipping,
}: Props) {
  const percent = Math.min(100, Math.round((subtotalCents / freeShippingThresholdCents) * 100));
  return (
    <div>
      <p className="text-sm">
        {qualifiesForFreeShipping
          ? "You've unlocked free shipping."
          : `Add ${formatPrice(freeShippingRemainingCents)} more for free shipping.`}
      </p>
      <div
        role="progressbar"
        aria-label="Progress to free shipping"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="bg-muted mt-2 h-2 overflow-hidden rounded-full"
      >
        <div className="bg-primary h-full rounded-full transition-[width] duration-300" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-muted-foreground mt-1 text-xs">Free shipping over {formatPrice(freeShippingThresholdCents)}</p>
    </div>
  );
}
