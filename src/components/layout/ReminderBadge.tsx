"use client";

import { useReminders } from "@/hooks/use-reminders";
import { cn } from "@/lib/utils";

/** Jumlah pengingat aktif: merah muda kalau ada yang lewat batas, kuning kalau baru mendekati. */
export function ReminderBadge({ className }: { className?: string }) {
  const { data: reminders = [] } = useReminders();
  if (reminders.length === 0) return null;
  const danger = reminders.some((r) => r.severity === "danger");
  return (
    <span className={cn("px-1 py-0.5 font-pixel text-[8px] leading-none text-ink", danger ? "bg-cartoon-pink" : "bg-cartoon-yellow", className)}>
      {reminders.length}
    </span>
  );
}
