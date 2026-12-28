import type { Metadata } from "next";
import DoaView from "@/components/views/DoaView";
import { quranFont } from "@/lib/quranFont";

export const metadata: Metadata = { title: "Doa Harian" };

export default function Page() {
  return (
    <div className={quranFont.variable}>
      <DoaView />
    </div>
  );
}
