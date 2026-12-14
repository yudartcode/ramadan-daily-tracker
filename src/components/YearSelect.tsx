const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

// The same seasons as the built-in start dates, in both calendars.
const GREGORIAN = range(2025, 2040);
const HIJRI = range(1446, 1462);

/** Label for the season. A saved year outside the lists stays selectable. */
export default function YearSelect({ year, onChange, className }: { year: number; onChange: (year: number) => void; className: string }) {
  const listed = GREGORIAN.includes(year) || HIJRI.includes(year);
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-muted">Tahun (label)</span>
      <select className={className} value={year} onChange={(e) => onChange(Number(e.target.value))}>
        {!listed && <option value={year}>{year}</option>}
        <optgroup label="Masehi">
          {GREGORIAN.map((y) => <option key={y} value={y}>{y}</option>)}
        </optgroup>
        <optgroup label="Hijriah">
          {HIJRI.map((y) => <option key={y} value={y}>{y}</option>)}
        </optgroup>
      </select>
    </label>
  );
}
