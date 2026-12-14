import type { Place } from "./types";

type Row = [label: string, lat: number, lng: number];

const WIB: Row[] = [
  ["Banda Aceh", 5.55, 95.32], ["Medan", 3.59, 98.67], ["Padang", -0.95, 100.35], ["Pekanbaru", 0.51, 101.45],
  ["Tanjung Pinang", 0.92, 104.45], ["Batam", 1.08, 104.03], ["Jambi", -1.61, 103.61], ["Bengkulu", -3.8, 102.27],
  ["Palembang", -2.98, 104.75], ["Pangkal Pinang", -2.13, 106.11], ["Bandar Lampung", -5.43, 105.26],
  ["Serang", -6.12, 106.15], ["Tangerang", -6.18, 106.63], ["Jakarta", -6.18, 106.83], ["Depok", -6.4, 106.82],
  ["Bogor", -6.6, 106.8], ["Bekasi", -6.24, 106.99], ["Bandung", -6.91, 107.61], ["Cirebon", -6.73, 108.55],
  ["Semarang", -6.97, 110.42], ["Surakarta", -7.57, 110.83], ["Yogyakarta", -7.8, 110.37], ["Surabaya", -7.26, 112.75],
  ["Malang", -7.98, 112.63], ["Pontianak", -0.03, 109.34], ["Palangka Raya", -2.21, 113.92],
];
const WITA: Row[] = [
  ["Denpasar", -8.65, 115.22], ["Mataram", -8.58, 116.12], ["Kupang", -10.17, 123.61], ["Banjarmasin", -3.32, 114.59],
  ["Balikpapan", -1.24, 116.85], ["Samarinda", -0.5, 117.15], ["Tanjung Selor", 2.84, 117.37], ["Makassar", -5.15, 119.43],
  ["Mamuju", -2.68, 118.89], ["Palu", -0.9, 119.87], ["Kendari", -3.97, 122.51], ["Gorontalo", 0.54, 123.06],
  ["Manado", 1.47, 124.84],
];
const WIT: Row[] = [
  ["Ambon", -3.7, 128.18], ["Ternate", 0.79, 127.38], ["Sorong", -0.88, 131.26], ["Manokwari", -0.86, 134.06],
  ["Nabire", -3.37, 135.5], ["Timika", -4.55, 136.89], ["Wamena", -4.1, 138.95], ["Jayapura", -2.53, 140.72],
  ["Merauke", -8.5, 140.4],
];

const toPlaces = (rows: Row[], timeZone: string): Place[] => rows.map(([label, lat, lng]) => ({ label, lat, lng, timeZone }));

/** Provincial capitals and large cities. Coordinates are city centres, rounded to about a kilometre. */
export const CITIES: Place[] = [
  ...toPlaces(WIB, "Asia/Jakarta"),
  ...toPlaces(WITA, "Asia/Makassar"),
  ...toPlaces(WIT, "Asia/Jayapura"),
].sort((a, b) => a.label.localeCompare(b.label));
