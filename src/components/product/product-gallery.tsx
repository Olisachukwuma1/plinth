"use client";

import Image from "next/image";
import { skipOptimization } from "@/lib/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const list = images.length > 0 ? images : ["/images/placeholder.svg"];
  const [active, setActive] = useState(0);

  return (
    <div>
      <div className="bg-muted relative aspect-square overflow-hidden rounded-2xl border">
        <Image src={list[active]} alt={name} fill priority unoptimized={skipOptimization(list[active])} sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
      </div>
      {list.length > 1 && (
        <ul className="mt-3 flex gap-2">
          {list.map((src, i) => (
            <li key={src + i}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Show image ${i + 1} of ${list.length}`}
                aria-current={i === active}
                className={cn(
                  "bg-muted relative size-16 overflow-hidden rounded-lg border",
                  i === active && "ring-primary ring-2",
                )}
              >
                <Image src={src} alt="" fill unoptimized={skipOptimization(src)} sizes="64px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
