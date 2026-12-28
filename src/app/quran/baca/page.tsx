import type { Metadata } from "next";
import { Suspense } from "react";
import Loading from "@/components/Loading";
import ReaderView from "@/components/views/ReaderView";
import { quranFont } from "@/lib/quranFont";

export const metadata: Metadata = { title: "Baca Al-Qur'an" };

export default function Page() {
  return (
    <div className={quranFont.variable}>
      {/* The surah is in the query string: one static page serves all 114, also offline. */}
      <Suspense fallback={<Loading />}>
        <ReaderView />
      </Suspense>
    </div>
  );
}
