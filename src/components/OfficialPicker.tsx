"use client";

import { useCallback, useState } from "react";
import { useLoad } from "@/hooks/useLoad";
import { loadRegencies, PROVINCES } from "@/lib/official";
import type { Place } from "@/lib/types";
import { useRamadanStore } from "@/store/useRamadanStore";

const selectCls = "w-full rounded-lg border border-control bg-background px-3 py-2";

/** Optional: replaces the calculated times with the Kemenag schedule of a regency. */
export default function OfficialPicker({ place }: { place: Place }) {
  const setPlace = useRamadanStore((s) => s.setPlace);
  const [province, setProvince] = useState(place.official?.province ?? "");
  const clear = () => {
    const rest = { ...place };
    delete rest.official;
    setPlace(rest);
  };

  return (
    <fieldset className="flex flex-col gap-3 border-t border-border pt-3">
      <legend className="sr-only">Jadwal Kemenag</legend>
      <p className="text-muted">
        <span className="font-medium text-foreground">Jadwal Kemenag (opsional).</span> Nama provinsi dan kabupaten/kota yang dipilih
        dikirim ke EQuran.id. Setelah dimuat, jadwalnya tersedia juga saat offline.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-1">
          <span className="text-muted">Provinsi</span>
          <select
            className={selectCls}
            value={province}
            onChange={(e) => {
              setProvince(e.target.value);
              if (place.official) clear();
            }}
          >
            <option value="">Tidak dipakai</option>
            {PROVINCES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        {province && (
          <RegencySelect
            key={province}
            province={province}
            value={place.official?.regency ?? ""}
            onChange={(regency) => (regency ? setPlace({ ...place, official: { province, regency } }) : clear())}
          />
        )}
      </div>
    </fieldset>
  );
}

function RegencySelect({ province, value, onChange }: { province: string; value: string; onChange: (regency: string) => void }) {
  const load = useCallback(() => loadRegencies(province), [province]);
  const { data, failed, retry } = useLoad(load);
  const names = data ?? [];

  if (failed) {
    return (
      <p role="alert" className="self-end">
        Daftar daerah belum bisa dimuat.{" "}
        <button
          type="button"
          className="font-medium text-primary underline"
          onClick={retry}
        >
          Coba lagi
        </button>
      </p>
    );
  }
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-muted">Kabupaten/kota</span>
      <select className={selectCls} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{names.length ? "Pilih kabupaten/kota" : "Memuat…"}</option>
        {value && !names.includes(value) && <option>{value}</option>}
        {names.map((n) => <option key={n}>{n}</option>)}
      </select>
    </label>
  );
}
