"use client";

import { Check } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** A toggle button styled as a pill. The filled accent means "on", and aria-pressed says so too. */
export function Pill({ pressed, onClick, showCheck = false, size = "sm", children }: {
  pressed: boolean;
  onClick: () => void;
  showCheck?: boolean;
  size?: "sm" | "lg";
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        buttonVariants({ variant: pressed ? "default" : "outline", size: "sm" }),
        "rounded-full",
        size === "lg" ? "h-11 px-4 text-base" : "h-8 px-3.5",
      )}
    >
      {showCheck && pressed && <Check aria-hidden="true" className="size-4" />}
      {children}
    </button>
  );
}
