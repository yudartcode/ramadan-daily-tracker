"use client";

import { useState } from "react";
import { CITIES } from "@/lib/cities";
import { useRamadanStore } from "@/store/useRamadanStore";
import OfficialPicker from "./OfficialPicker";

const MY_PLACE = "Lokasi saya";
/** Two decimals is about a kilometre: precise enough for prayer times, vague enough for privacy. */
const coarse = (n: number) => Math.round(n * 100) / 100;

export default function PlacePicker() {
  const { place, setPlace } = useRamadanStore();
  const [status, setStatus] = useState<string | null>(null);

  const locate = () => {
    if (!("geolocation" in navigator)) return setStatus("Browser ini tidak mendukung lokasi. Pilih kota saja.");
    setStatus("Mencari lokasi…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPlace({
          label: MY_PLACE,
          lat: coarse(coords.latitude),
          lng: coarse(coords.longitude),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
        setStatus("Lokasi disimpan.");
      },
      (e) => setStatus(e.code === e.PERMISSION_DENIED ? "Izin lokasi ditolak. Pilih kota saja." : "Lokasi tidak ditemukan. Pilih kota saja."),
      { timeout: 15_000, maximumAge: 600_000 },
    );
  };

  return (
    <div id="jadwal" className="flex scroll-mt-20 flex-col gap-3 text-sm">
      <p className="text-muted">
        Jadwal dihitung di perangkat ini. Lokasi ini hanya disimpan di browser dan tidak dikirim ke mana pun.
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 basis-48 flex-col gap-1">
          <span className="text-muted">Kota terdekat</span>
          <select
            className="w-full rounded-lg border border-control bg-background px-3 py-2"
            value={place?.label ?? ""}
            onChange={(e) => {
              setPlace(CITIES.find((c) => c.label === e.target.value) ?? null);
              setStatus(null);
            }}
          >
            <option value="">Tidak ada (sembunyikan jadwal)</option>
            {place && !CITIES.some((c) => c.label === place.label) && <option value={place.label}>{place.label}</option>}
            {CITIES.map((c) => (
              <option key={c.label} value={c.label}>{c.label}</option>
            ))}
          </select>
        </label>
        <button className="rounded-lg border border-border px-4 py-2" onClick={locate}>Pakai lokasi saya</button>
      </div>
      <p role="status" className="empty:hidden">{status}</p>
      {place && <OfficialPicker key={`${place.label} ${place.lat} ${place.lng}`} place={place} />}
    </div>
  );
}
