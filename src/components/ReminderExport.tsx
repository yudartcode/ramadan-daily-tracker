"use client";

import { useState } from "react";
import { useSchedule } from "@/hooks/useSchedule";
import { useToday } from "@/hooks/useToday";
import { download } from "@/lib/backup";
import { dateForDay } from "@/lib/dates";
import { periodIsOver, reminderCalendar } from "@/lib/calendar";
import { useRamadanStore } from "@/store/useRamadanStore";
import ScheduleSource from "./ScheduleSource";

const field = "rounded-lg border border-control bg-background px-2 py-1";

export default function ReminderExport() {
  const { settings, place } = useRamadanStore();
  const now = useToday();
  const schedule = useSchedule(dateForDay(settings, 1), dateForDay(settings, settings.totalDays));
  const [sahur, setSahur] = useState(true);
  const [sahurLead, setSahurLead] = useState(45);
  const [iftar, setIftar] = useState(true);
  const [review, setReview] = useState(true);
  const [reviewAt, setReviewAt] = useState("21:00");

  const over = periodIsOver(settings, now);
  const anything = (place && (sahur || iftar)) || (review && reviewAt);

  const save = () =>
    download(
      `pengingat-ramadan-${settings.year}.ics`,
      reminderCalendar(settings, place, { sahur: sahur ? sahurLead : null, iftar, review: review && reviewAt ? reviewAt : null }, new Date(), schedule?.on),
      "text/calendar",
    );

  const row = "flex flex-wrap items-center gap-x-3 gap-y-1";
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="text-muted">
        Unduh file kalender berisi pengingat untuk {settings.totalDays} hari, lalu buka dengan aplikasi kalender. Pengingat tetap
        berbunyi walau Ramadan Daily ditutup.
      </p>
      <div className={row}>
        <label className="flex items-center gap-3">
          <input type="checkbox" className="habit-check" checked={sahur && !!place} disabled={!place} onChange={() => setSahur(!sahur)} />
          Sahur
        </label>
        <select className={field} aria-label="Waktu pengingat sahur" value={sahurLead} disabled={!place || !sahur} onChange={(e) => setSahurLead(Number(e.target.value))}>
          {[30, 45, 60, 90].map((m) => (
            <option key={m} value={m}>{m} menit sebelum imsak</option>
          ))}
        </select>
      </div>
      <label className={row}>
        <input type="checkbox" className="habit-check" checked={iftar && !!place} disabled={!place} onChange={() => setIftar(!iftar)} />
        Buka puasa, saat Maghrib
      </label>
      {!place && <p className="text-xs text-muted">Pilih kota di Jadwal Sholat untuk pengingat sahur dan buka puasa.</p>}
      {schedule && <ScheduleSource status={schedule.status} />}
      <div className={row}>
        <label className="flex items-center gap-3">
          <input type="checkbox" className="habit-check" checked={review} onChange={() => setReview(!review)} />
          Catat habit, pukul
        </label>
        <input type="time" className={field} aria-label="Jam pengingat catat habit" value={reviewAt} disabled={!review} onChange={(e) => setReviewAt(e.target.value)} />
      </div>
      <button
        className="self-start rounded-lg bg-primary px-4 py-2 font-medium text-surface disabled:opacity-40"
        disabled={over || !anything || schedule?.status === "loading"}
        onClick={save}
      >
        Unduh pengingat (.ics)
      </button>
      <p className="text-xs text-muted">
        {over
          ? "Periode Ramadan ini sudah selesai."
          : "Jika tanggal atau lokasi berubah, unduh dan buka lagi. Sebagian aplikasi, seperti Google Calendar, bisa memakai pengaturan notifikasinya sendiri; cek satu acara setelah impor."}
      </p>
    </div>
  );
}
