"use client";

import { ChevronDown } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { UrlState } from "@/lib/shop-url";
import { cn } from "@/lib/utils";
import { SORT_LABELS, SORT_OPTIONS, type SortOption } from "./sort-options";
import { useShopNavigation } from "./use-shop-navigation";

/** Desktop sort dropdown. The label "Sort" is always visible next to the current choice. */
export function SortMenu({ query }: { query: UrlState }) {
  const { go } = useShopNavigation(query);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Sort: ${SORT_LABELS[query.sort]}`}
        className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-2 px-3")}
      >
        <span className="text-muted-foreground">Sort</span>
        <span className="font-medium">{SORT_LABELS[query.sort]}</span>
        <ChevronDown aria-hidden="true" className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuRadioGroup value={query.sort} onValueChange={(value) => go({ sort: value as SortOption })}>
          {SORT_OPTIONS.map((option) => (
            <DropdownMenuRadioItem key={option} value={option}>
              {SORT_LABELS[option]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
