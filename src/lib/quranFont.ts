import { Scheherazade_New } from "next/font/google";

/** "latin" holds the spaces; only listed subsets are stored for offline use. Has every mark used in the Kemenag text; many system fonts miss some of them. */
export const quranFont = Scheherazade_New({ weight: "400", subsets: ["arabic", "latin"], variable: "--font-quran" });
