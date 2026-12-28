import type { Metadata } from "next";
import TodayView from "@/components/views/TodayView";
import { quranFont } from "@/lib/quranFont";

export const metadata: Metadata = { title: "Hari Ini" };

export default function Page() {
  return (
    <div className={quranFont.variable}>
      <TodayView />
    </div>
  );
}
