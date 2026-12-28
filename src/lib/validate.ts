import { isValid, parseISO } from "date-fns";
import { defaultQuran, defaultStartDate, newId } from "./defaults";
import { isProvince } from "./official";
import { isAyahRef, sameAyah, TOTAL_PAGES } from "./quran";
import { DEFAULT_QARI, isQari } from "./recitation";
import { MAX_AMOUNT, MAX_KHATAM, MAX_UNIT, type AppData, type AyahRef, type Habit, type HabitKind, type Khatam, type Place, type Quran, type RamadanData, type Season, type Settings } from "./types";

export const MIN_YEAR = 1400; // allows Hijri labels such as 1448
export const MAX_YEAR = 2100;

type Obj = Record<string, unknown>;

const isObj = (x: unknown): x is Obj => !!x && typeof x === "object" && !Array.isArray(x);

export const isIsoDate = (x: unknown): x is string =>
  typeof x === "string" && /^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(x) && isValid(parseISO(x));

export const isYear = (x: unknown): x is number =>
  typeof x === "number" && Number.isInteger(x) && x >= MIN_YEAR && x <= MAX_YEAR;

export const isAmount = (x: unknown): x is number =>
  typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= MAX_AMOUNT;

const KINDS: readonly unknown[] = ["daily", "optional", "target"] satisfies HabitKind[];

/** Fields added after the first release: absent or unusable values get a default in both modes. */
function parseHabit(h: Obj, id: string): Habit {
  const target = isAmount(h.target) && h.target > 0 ? h.target : undefined;
  const unit = typeof h.unit === "string" ? h.unit.trim().slice(0, MAX_UNIT) : "";
  const kind = KINDS.includes(h.kind) ? (h.kind as HabitKind) : "daily";
  return {
    id,
    name: (h.name as string).trim() || "Tanpa nama",
    kind: kind === "target" && !target ? "daily" : kind,
    ...(target && { target }),
    ...(unit && { unit }),
  };
}

function parseExcused(x: unknown): number[] {
  if (!Array.isArray(x)) return [];
  const days = x.filter((d): d is number => Number.isInteger(d) && d >= 1 && d <= 30);
  return [...new Set(days)].sort((a, b) => a - b);
}

/**
 * Strict mode (import) rejects structural damage. Repair mode (loading what this browser
 * already has) salvages as much as possible, because rejecting means losing ticks.
 * Quirks the first release allowed (empty names, odd years) are fixed in both modes.
 */
function parseSettings(x: unknown, repair: boolean): Settings {
  const s = isObj(x) ? x : {};
  if (!repair && !isObj(x)) throw new Error("bagian pengaturan tidak ada");
  if (!repair && !isIsoDate(s.startDate)) throw new Error("tanggal 1 Ramadan tidak valid");
  if (!repair && s.totalDays !== 29 && s.totalDays !== 30) throw new Error("jumlah hari harus 29 atau 30");
  const startDate = isIsoDate(s.startDate) ? s.startDate : defaultStartDate();
  return {
    startDate,
    year: isYear(s.year) ? s.year : Number(startDate.slice(0, 4)),
    totalDays: s.totalDays === 29 ? 29 : 30,
  };
}

function parseData(x: unknown, repair: boolean): RamadanData {
  if (!isObj(x)) throw new Error("isi file bukan data Ramadan Daily");
  const settings = parseSettings(x.settings, repair);
  if (!Array.isArray(x.habits)) throw new Error("daftar habit tidak ada");
  if (!repair && x.checks != null && !isObj(x.checks)) throw new Error("data centang tidak valid");
  const rawChecks = isObj(x.checks) ? x.checks : {};

  const habits: Habit[] = [];
  const rawAmounts = isObj(x.amounts) ? x.amounts : {};
  const rows: [string, boolean[]][] = [];
  const amountRows: [string, number[]][] = [];
  const seen = new Set<string>();
  for (const h of x.habits as unknown[]) {
    if (!isObj(h) || typeof h.id !== "string" || !h.id || typeof h.name !== "string") {
      if (repair) continue;
      throw new Error("ada habit yang tidak valid");
    }
    if (seen.has(h.id) && !repair) throw new Error("ada ID habit ganda");
    const row = Object.hasOwn(rawChecks, h.id) ? rawChecks[h.id] : undefined;
    if (row !== undefined && !Array.isArray(row) && !repair) {
      throw new Error(`data centang untuk "${h.name}" tidak valid`);
    }
    const id = seen.has(h.id) ? newId() : h.id;
    seen.add(id);
    habits.push(parseHabit(h, id));
    if (Array.isArray(row)) rows.push([id, Array.from(row.slice(0, 30), (v) => v === true)]);
    const amounts = Object.hasOwn(rawAmounts, h.id) ? rawAmounts[h.id] : undefined;
    if (Array.isArray(amounts)) amountRows.push([id, Array.from(amounts.slice(0, 30), (v) => (isAmount(v) ? v : 0))]);
  }
  return {
    settings,
    habits,
    checks: Object.fromEntries(rows),
    amounts: Object.fromEntries(amountRows),
    excused: parseExcused(x.excused),
  };
}

function parseArchives(x: unknown, repair: boolean): Season[] {
  if (x === undefined) return [];
  if (!Array.isArray(x)) {
    if (repair) return [];
    throw new Error("data arsip tidak valid");
  }
  const seen = new Set<string>();
  return x.flatMap((raw: unknown) => {
    try {
      const data = parseData(raw, repair);
      const rawId = (raw as Obj).id;
      const id = typeof rawId === "string" && rawId && !seen.has(rawId) ? rawId : newId();
      seen.add(id);
      return [{ ...data, id }];
    } catch (e) {
      if (repair) return [];
      throw e;
    }
  });
}

/** A plan only makes sense with the habit that holds its pages. */
export const khatamFor = (khatam: Khatam | null, habits: Habit[]): Khatam | null =>
  khatam && habits.some((h) => h.id === khatam.habitId && h.target) ? khatam : null;

const parseRef = (x: unknown): AyahRef | null =>
  isObj(x) && isAyahRef(x.surah, x.ayah) ? { surah: x.surah as number, ayah: x.ayah as number } : null;

function parseKhatam(x: unknown): Khatam | null {
  if (!isObj(x) || typeof x.habitId !== "string") return null;
  const { habitId, times, start } = x;
  if (!isAmount(times) || times < 1 || times > MAX_KHATAM) return null;
  return { habitId, times, start: isAmount(start) && start <= times * TOTAL_PAGES ? start : 0 };
}

/** Lenient in both modes: a broken bookmark is no reason to refuse someone's backup. */
function parseQuran(x: unknown, habits: Habit[]): Quran {
  if (!isObj(x)) return defaultQuran();
  const refs = (Array.isArray(x.bookmarks) ? x.bookmarks : []).map(parseRef).filter((r) => r !== null);
  return {
    khatam: khatamFor(parseKhatam(x.khatam), habits),
    last: parseRef(x.last),
    bookmarks: refs.filter((r, i) => refs.findIndex((o) => sameAyah(o, r)) === i),
    showLatin: x.showLatin !== false,
    showTranslation: x.showTranslation !== false,
    qari: isQari(x.qari) ? x.qari : DEFAULT_QARI,
  };
}

/** `archives` and `quran` are undefined when the file predates them, so the caller can keep its own. */
export type ImportedData = RamadanData & { archives?: Season[]; quran?: Quran };

/** Validates an imported file. Throws an Error with an Indonesian message. */
export function parseImport(x: unknown): ImportedData {
  const data = parseData(x, false);
  const { archives, quran } = x as Obj;
  return {
    ...data,
    ...(archives !== undefined && { archives: parseArchives(archives, false) }),
    ...(quran !== undefined && { quran: parseQuran(quran, data.habits) }),
  };
}

function parsePlace(x: unknown): Place | null {
  if (!isObj(x) || typeof x.label !== "string" || typeof x.timeZone !== "string") return null;
  const { label, lat, lng, timeZone } = x;
  if (typeof lat !== "number" || typeof lng !== "number" || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) return null;
  try {
    new Intl.DateTimeFormat("en", { timeZone }); // throws on an unknown zone
  } catch {
    return null;
  }
  const { province, regency } = isObj(x.official) ? x.official : {};
  const official = isProvince(province) && typeof regency === "string" && regency ? { province, regency } : undefined;
  return { label, lat, lng, timeZone, ...(official && { official }) };
}

const timestamp = (x: unknown) => (typeof x === "string" && isValid(parseISO(x)) ? x : null);

/** Salvages data stored in this browser. Throws when there is nothing usable. */
export function parseStored(x: unknown): AppData {
  const data = parseData(x, true);
  const o = x as Obj;
  return {
    ...data,
    archives: parseArchives(o.archives, true),
    quran: parseQuran(o.quran, data.habits),
    place: parsePlace(o.place),
    lastExportAt: timestamp(o.lastExportAt),
    backupSnoozedAt: timestamp(o.backupSnoozedAt),
    // Data saved before first-run setup existed belongs to an existing user.
    onboarded: o.onboarded !== false,
  };
}
