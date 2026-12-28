import { describe, expect, it } from "vitest";
import { findTilawahHabit, isAyahRef, juzOf, juzStart, khatamProgress, moveTotal, pageOf, pagesDone, pageStart, resumeAt, SURAHS, sum, totalAtPage, TOTAL_JUZ, TOTAL_PAGES } from "./quran";
import { DAILY_AYAHS } from "./dailyAyahs";
import { audioUrl } from "./recitation";
import { parseSurah, parseTafsir } from "./quranApi";
import { parseImport, parseStored } from "./validate";

const at = (surah: number, ayah: number) => ({ surah, ayah });

describe("mushaf structure", () => {
  it("has the known totals", () => {
    expect([SURAHS.length, TOTAL_PAGES, TOTAL_JUZ, sum(SURAHS.map((s) => s.ayahs))]).toEqual([114, 604, 30, 6236]);
  });
  it("finds pages and juz", () => {
    expect([pageOf(at(1, 7)), pageOf(at(2, 1)), pageOf(at(2, 255)), pageOf(at(18, 1)), pageOf(at(114, 6))]).toEqual([1, 2, 42, 293, 604]);
    expect([juzOf(at(2, 141)), juzOf(at(2, 142)), juzOf(at(78, 1))]).toEqual([1, 2, 30]);
    expect(pageStart(604)).toEqual(at(112, 1));
    expect(juzStart(30)).toEqual(at(78, 1));
  });
  it("counts a page only once its last ayah is read", () => {
    expect([pagesDone(at(1, 6)), pagesDone(at(1, 7)), pagesDone(at(2, 4)), pagesDone(at(2, 5)), pagesDone(at(114, 6))]).toEqual([0, 1, 1, 2, 604]);
  });
});

describe("moveTotal", () => {
  it("adds to the day, or to the start before Ramadan", () => {
    expect(moveTotal([5], 10, 3, 40)).toEqual({ row: [5, 0, 25], start: 10 });
    expect(moveTotal([], 0, 0, 12)).toEqual({ row: [], start: 12 });
  });
  it("takes back from the latest day first", () => {
    expect(moveTotal([5, 10, 3], 4, 3, 12)).toEqual({ row: [5, 3, 0], start: 4 });
    expect(moveTotal([5, 10], 4, 5, 1)).toEqual({ row: [0, 0], start: 1 });
  });
});

describe("rounds", () => {
  it("starts the next round after a khatam, but allows correcting the end", () => {
    expect(totalAtPage(600, 2, 604)).toBe(604);
    expect(totalAtPage(604, 2, 604)).toBe(604);
    expect(totalAtPage(604, 2, 600)).toBe(600);
    expect(totalAtPage(604, 2, 3)).toBe(607);
    expect(totalAtPage(604, 1, 3)).toBe(3);
    expect(totalAtPage(1208, 2, 604)).toBe(1208);
  });
});

describe("khatamProgress", () => {
  it("spreads the rest over the remaining days and keeps today's quota fixed", () => {
    expect(khatamProgress({ times: 1, start: 0 }, [], 0, 30)).toMatchObject({ quota: 21, page: 0, round: 1 });
    expect(khatamProgress({ times: 1, start: 0 }, [4], 2, 30).quota).toBe(21);
    expect(khatamProgress({ times: 1, start: 0 }, [4, 10], 2, 30)).toMatchObject({ quota: 21, today: 10, total: 14 });
  });
  it("handles the end of a round and of the plan", () => {
    expect(khatamProgress({ times: 2, start: 604 }, [], 1, 30)).toMatchObject({ round: 2, page: 0, finished: false });
    expect(khatamProgress({ times: 1, start: 600 }, [9], 1, 30)).toMatchObject({ round: 1, page: 604, finished: true });
  });
});

it("resumes inside an unfinished page, otherwise at the next page", () => {
  expect(resumeAt(at(2, 7), 2)).toEqual(at(2, 8));
  expect(resumeAt(at(18, 10), 2)).toEqual(at(2, 6));
  expect(resumeAt(null, 0)).toEqual(at(1, 1));
});

it("links to a tilawah habit unless it counts something else", () => {
  const h = { id: "a", name: "Tilawah Al-Qur'an" };
  expect(findTilawahHabit([{ ...h, kind: "daily" }])).toBeTruthy();
  expect(findTilawahHabit([{ ...h, kind: "target", target: 1, unit: "Halaman" }])).toBeTruthy();
  expect(findTilawahHabit([{ ...h, kind: "target", target: 1, unit: "juz" }])).toBeUndefined();
});

describe("parseSurah", () => {
  const row = (n: number) => ({ nomorAyat: n, teksArab: "ا ", teksLatin: "a", teksIndonesia: "x", audio: {} });
  it("keeps text only and rejects incomplete replies", () => {
    expect(parseSurah({ data: { ayat: [1, 2, 3].map(row) } }, 108)[0]).toEqual({ arabic: "ا", latin: "a", translation: "x" });
    for (const ayat of [null, [], [1, 2].map(row), [1, 3, 2].map(row), [null, null, null]]) {
      expect(() => parseSurah({ data: { ayat } }, 108)).toThrow();
    }
    expect(() => parseSurah(null, 108)).toThrow();
  });
});

it("reads tafsir only when complete", () => {
  const rows = [1, 2, 3].map((ayat) => ({ ayat, teks: ` t${ayat}` }));
  expect(parseTafsir({ data: { tafsir: rows } }, 108)).toEqual(["t1", "t2", "t3"]);
  for (const tafsir of [null, rows.slice(1), [rows[1], rows[0], rows[2]]]) expect(() => parseTafsir({ data: { tafsir } }, 108)).toThrow();
});

it("builds audio addresses, falling back to the default reciter", () => {
  expect(audioUrl("03", at(2, 255))).toBe("https://cdn.equran.id/audio-partial/Abdurrahman-as-Sudais/002255.mp3");
  expect(audioUrl("?", at(114, 6))).toContain("Misyari-Rasyid-Al-Afasi/114006.mp3");
});

it("has a different existing ayah for each day", () => {
  expect(new Set(DAILY_AYAHS.map(([s, a]) => `${s}:${a}`)).size).toBe(30);
  for (const [s, a, arabic, translation] of DAILY_AYAHS) expect(isAyahRef(s, a) && !!arabic && !!translation).toBe(true);
});

describe("stored Quran data", () => {
  const base = {
    settings: { year: 2027, startDate: "2027-02-08", totalDays: 30 },
    habits: [{ id: "a", name: "Tilawah", kind: "target", target: 21, unit: "halaman" }],
    checks: {},
  };
  it("is optional, and repaired when damaged", () => {
    expect(parseImport(base)).not.toHaveProperty("quran");
    expect(parseStored(base).quran).toEqual({ khatam: null, last: null, bookmarks: [], showLatin: true, showTranslation: true, qari: "05" });
    const quran = { khatam: { habitId: "a", times: 1, start: -4 }, last: at(2, 287), bookmarks: [at(2, 255), at(2, 255), at(115, 1), null], showLatin: false, qari: "99" };
    expect(parseImport({ ...base, quran }).quran).toEqual({
      khatam: { habitId: "a", times: 1, start: 0 }, last: null, bookmarks: [at(2, 255)], showLatin: false, showTranslation: true, qari: "05",
    });
  });
  it("drops a plan whose habit is gone", () => {
    expect(parseStored({ ...base, quran: { khatam: { habitId: "zz", times: 1, start: 0 } } }).quran.khatam).toBeNull();
  });
});
