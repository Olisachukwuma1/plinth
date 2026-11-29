"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { markOrderShippedAction } from "@/app/actions/admin";
import type { DashboardData } from "@/types/admin";

// The dashboard uses GSAP and browser APIs, so it only renders on the client.
const GlassyDashboard = dynamic(() => import("@/components/ui/glassy-dashboard"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[60vh] items-center justify-center" role="status">
      <span className="text-muted-foreground text-sm">Loading dashboard...</span>
    </div>
  ),
});

export function AdminDashboard({ data }: { data: DashboardData }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  async function markShipped(orderId: string) {
    const result = await markOrderShippedAction(orderId);
    if (result.ok) router.refresh();
    return result.ok;
  }

  return (
    <GlassyDashboard
      data={data}
      initialTheme={resolvedTheme === "dark" ? "dark" : "light"}
      onThemeChange={setTheme}
      onMarkShipped={markShipped}
    />
  );
}
