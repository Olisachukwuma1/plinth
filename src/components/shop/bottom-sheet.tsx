"use client";

import { useRef, useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

const CLOSE_DISTANCE = 80; // px the handle must be dragged down to dismiss

/**
 * A bottom sheet built on the installed Sheet (a modal dialog), so focus is trapped inside it,
 * Escape and a tap on the backdrop close it, and focus returns to the button that opened it.
 * Dragging the handle and title area down also closes it.
 */
export function BottomSheet({ open, onOpenChange, title, description, footer, children }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const startY = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    startY.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (startY.current !== null) setDragY(Math.max(0, event.clientY - startY.current));
  }
  function onPointerEnd() {
    if (startY.current === null) return;
    const shouldClose = dragY > CLOSE_DISTANCE;
    startY.current = null;
    setDragY(0);
    if (shouldClose) onOpenChange(false);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[85dvh] gap-0 rounded-t-2xl p-0"
        style={dragY > 0 ? { transform: `translateY(${dragY}px)`, transition: "none" } : undefined}
      >
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          className="cursor-grab touch-none pt-3"
        >
          <div aria-hidden="true" className="bg-muted-foreground/40 mx-auto h-1.5 w-12 rounded-full" />
          <SheetHeader className="px-4 pt-3 pb-2">
            <SheetTitle className="text-lg">{title}</SheetTitle>
            <SheetDescription className="sr-only">{description}</SheetDescription>
          </SheetHeader>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{children}</div>
        {footer && (
          <div className="bg-popover flex gap-3 border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>
        )}
      </SheetContent>
    </Sheet>
  );
}
