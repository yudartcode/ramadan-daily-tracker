import type { Metadata } from "next";
import DashboardView from "@/components/views/DashboardView";

export const metadata: Metadata = { title: { absolute: "Dashboard | Ramadan Daily" } };

export default function Page() {
  return <DashboardView />;
}
