import type { Metadata } from "next";
import TodayView from "@/components/views/TodayView";

export const metadata: Metadata = { title: "Hari Ini" };

export default function Page() {
  return <TodayView />;
}
