import { getDaysInMonth } from "date-fns";
import { cachedJson } from "./cachedJson";
import type { PrayerKey, PrayerTime } from "./prayer";
import type { OfficialPlace } from "./types";

const API = "https://equran.id/api/v2/shalat";
const CACHE = "jadwal-kemenag-v1";

const OFFSETS = { "Asia/Jakarta": "+07:00", "Asia/Makassar": "+08:00", "Asia/Jayapura": "+09:00" } as const;
type Zone = keyof typeof OFFSETS;

/** Province names as EQuran.id spells them, with the zone its clock times are in. */
const ZONES: Record<string, Zone> = Object.fromEntries(
  (
    [
      ["Asia/Jakarta", ["Aceh", "Banten", "Bengkulu", "D.I. Yogyakarta", "DKI Jakarta", "Jambi", "Jawa Barat", "Jawa Tengah", "Jawa Timur", "Kalimantan Barat", "Kalimantan Tengah", "Kepulauan Bangka Belitung", "Kepulauan Riau", "Lampung", "Riau", "Sumatera Barat", "Sumatera Selatan", "Sumatera Utara"]],
      ["Asia/Makassar", ["Bali", "Gorontalo", "Kalimantan Selatan", "Kalimantan Timur", "Kalimantan Utara", "Nusa Tenggara Barat", "Nusa Tenggara Timur", "Sulawesi Barat", "Sulawesi Selatan", "Sulawesi Tengah", "Sulawesi Tenggara", "Sulawesi Utara"]],
      ["Asia/Jayapura", ["Maluku", "Maluku Utara", "Papua", "Papua Barat"]],
    ] as const
  ).flatMap(([zone, names]) => names.map((name) => [name, zone])),
);
export const PROVINCES = Object.keys(ZONES).sort();
export const isProvince = (x: unknown): x is string => typeof x === "string" && Object.hasOwn(ZONES, x);
export const zoneOf = (official: OfficialPlace): Zone => ZONES[official.province];

const COLUMNS: [PrayerKey, string][] = [
  ["imsak", "Imsak"], ["subuh", "Subuh"], ["terbit", "Terbit"], ["dzuhur", "Dzuhur"], ["ashar", "Ashar"], ["maghrib", "Maghrib"], ["isya", "Isya"],
];

/** ISO date -> clock times, in the order of COLUMNS. */
export type OfficialDays = Record<string, string[]>;

/** Throws unless every day of the month is there with every time. `month` is "yyyy-MM". */
export function parseMonth(x: unknown, month: string): OfficialDays {
  const rows = (x as { data?: { jadwal?: unknown } } | null)?.data?.jadwal;
  if (!Array.isArray(rows)) throw new Error("invalid schedule");
  const days: OfficialDays = {};
  for (const row of rows as (Record<string, unknown> | null)[]) {
    const date = row?.tanggal_lengkap;
    const times = COLUMNS.map(([key]) => row?.[key]);
    if (typeof date !== "string" || !date.startsWith(`${month}-`)) throw new Error("invalid date");
    if (!times.every((t): t is string => typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) throw new Error("invalid time");
    days[date] = times;
  }
  const [year, number] = month.split("-").map(Number);
  if (Object.keys(days).length !== getDaysInMonth(new Date(year, number - 1))) throw new Error("incomplete month");
  return days;
}

export function parseRegencies(x: unknown): string[] {
  const names = (x as { data?: unknown } | null)?.data;
  if (!Array.isArray(names) || names.length === 0 || !names.every((n) => typeof n === "string" && n)) throw new Error("invalid list");
  return names as string[];
}

export const loadRegencies = (province: string) =>
  cachedJson(CACHE, `${API}/kabkota?${new URLSearchParams({ provinsi: province })}`, parseRegencies);

export function loadMonth({ province, regency }: OfficialPlace, month: string): Promise<OfficialDays> {
  const [tahun, bulan] = month.split("-").map((n) => String(Number(n)));
  const query = new URLSearchParams({ provinsi: province, kabkota: regency, bulan, tahun });
  return cachedJson(CACHE, `${API}?${query}`, (x) => parseMonth(x, month));
}

export function officialTimes(days: OfficialDays, isoDate: string, zone: Zone): PrayerTime[] | null {
  const row = days[isoDate];
  return row ? COLUMNS.map(([key, label], i) => ({ key, label, at: new Date(`${isoDate}T${row[i]}:00${OFFSETS[zone]}`) })) : null;
}
