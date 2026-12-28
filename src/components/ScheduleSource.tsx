import type { Schedule } from "@/hooks/useSchedule";

const TEXT: Record<Schedule["status"], string> = {
  official: "Data Kemenag melalui EQuran.id.",
  calculated: "Perkiraan. Bisa selisih beberapa menit dari jadwal resmi Kemenag.",
  loading: "Memuat jadwal Kemenag. Sementara ini perkiraan perangkat.",
  failed: "Jadwal Kemenag belum bisa dimuat. Ini perkiraan perangkat, bisa selisih beberapa menit.",
};

export default function ScheduleSource({ status }: { status: Schedule["status"] }) {
  return <p className="text-xs text-muted">{TEXT[status]}</p>;
}
