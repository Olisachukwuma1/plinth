"use client";

import { Search, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import type { UrlState } from "@/lib/shop-url";
import { cn } from "@/lib/utils";
import { useShopNavigation } from "./use-shop-navigation";

/**
 * Search with the magnifier inside, submitted with Enter (no Search button) and a clear button
 * once there is text. It is a real GET form too, so it still works before JavaScript loads.
 * Render it with key={query.q} so it resets when the URL changes (Clear all, back button).
 */
export function SearchBox({ query, className }: { query: UrlState; className?: string }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(query.q ?? "");
  const { go } = useShopNavigation(query);

  function clear() {
    setValue("");
    input.current?.focus();
    if (query.q) go({ q: undefined });
  }

  return (
    <form
      role="search"
      action="/shop"
      className={cn("relative", className)}
      onSubmit={(event) => {
        event.preventDefault();
        go({ q: value.trim() || undefined });
      }}
    >
      {/* Keep the other filters when the form is submitted without JavaScript. */}
      {query.category && <input type="hidden" name="category" value={query.category} />}
      {query.organic && <input type="hidden" name="organic" value="true" />}
      {query.inSeason && <input type="hidden" name="inSeason" value="true" />}
      {query.sort !== "featured" && <input type="hidden" name="sort" value={query.sort} />}

      <label htmlFor={id} className="sr-only">
        Search produce
      </label>
      <Search aria-hidden="true" className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
      <Input
        ref={input}
        id={id}
        name="q"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search produce"
        autoComplete="off"
        enterKeyHint="search"
        maxLength={100}
        className="h-10 pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value && (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear search"
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md outline-none focus-visible:ring-3"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      )}
    </form>
  );
}
