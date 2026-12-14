"use client";

import BackupReminder from "@/components/BackupReminder";
import DailyChart from "@/components/DailyChart";
import HabitGrid from "@/components/HabitGrid";
import Header from "@/components/Header";
import Loading from "@/components/Loading";
import PeriodNotice from "@/components/PeriodNotice";
import PhaseSummary from "@/components/PhaseSummary";
import Setup from "@/components/Setup";
import { useHydrated } from "@/hooks/useHydrated";
import { useToday } from "@/hooks/useToday";
import { periodAt } from "@/lib/dates";
import { dayPercent, rangePercent, totalProgress } from "@/lib/stats";
import { useRamadanStore } from "@/store/useRamadanStore";

export default function DashboardView() {
  const hydrated = useHydrated();
  const now = useToday();
  const { settings, habits, checks, excused, toggle, onboarded } = useRamadanStore();
  if (!hydrated) return <Loading />;
  if (!onboarded) return <Setup />;

  const log = { habits, checks, excused };
  const { day: today, openDays } = periodAt(settings, now);
  const chartData = Array.from({ length: settings.totalDays }, (_, i) => ({
    day: i + 1,
    value: dayPercent(log, i + 1) * 100,
    excused: excused.includes(i + 1),
  }));

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Header
        year={settings.year}
        total={totalProgress(log, settings.totalDays)}
        soFar={today ? rangePercent(log, 1, today) : null}
        today={today}
        totalDays={settings.totalDays}
      />
      <PeriodNotice />
      <BackupReminder />
      <PhaseSummary log={log} totalDays={settings.totalDays} />
      <DailyChart data={chartData} today={today} openDays={openDays} />
      <HabitGrid
        log={log}
        totalDays={settings.totalDays}
        today={today}
        openDays={openDays}
        onToggle={toggle}
      />
    </div>
  );
}
