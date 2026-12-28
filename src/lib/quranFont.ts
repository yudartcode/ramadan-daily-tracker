import { Scheherazade_New } from "next/font/google";

/** Has every mark used in the Kemenag text; many system fonts miss some of them. */
export const quranFont = Scheherazade_New({ weight: "400", subsets: ["arabic"], variable: "--font-quran" });
