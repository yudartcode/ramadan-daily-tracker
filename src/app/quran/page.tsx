import type { Metadata } from "next";
import QuranView from "@/components/views/QuranView";
import { quranFont } from "@/lib/quranFont";

export const metadata: Metadata = { title: "Al-Qur'an" };

export default function Page() {
  return (
    <div className={quranFont.variable}>
      <QuranView />
    </div>
  );
}
