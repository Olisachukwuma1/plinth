import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { getDashboardData } from "@/lib/admin/dashboard";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminPage() {
  // Middleware is only a first gate: getDashboardData re-checks the admin role in the database.
  const data = await getDashboardData();
  return <AdminDashboard data={data} />;
}
